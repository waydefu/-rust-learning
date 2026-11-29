//! Write a complete static site. The build driver supplies generated UTF-8 files;
//! native Rust copies the static assets and owns publication to the local dist.
use std::{
    collections::HashSet,
    fs,
    io::{self, Write},
    path::{Path, PathBuf},
};

const INVALID: &str = "無效的網站產物資料";

fn valid_path(path: &str) -> bool {
    !path.is_empty()
        && path.split('/').all(|part| {
            !part.is_empty()
                && !matches!(part, "." | "..")
                && !part.ends_with('.')
                && part
                    .bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b"_.-".contains(&b))
        })
}

fn ordinary_dir(path: &Path) -> io::Result<()> {
    if fs::symlink_metadata(path)?.is_dir() {
        Ok(())
    } else {
        Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            "not a regular directory",
        ))
    }
}

fn copy_tree(from: &Path, to: &Path) -> io::Result<()> {
    ordinary_dir(from)?;
    fs::create_dir_all(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let ty = entry.file_type()?;
        let target = to.join(entry.file_name());
        if ty.is_dir() {
            copy_tree(&entry.path(), &target)?;
        } else if ty.is_file() {
            fs::copy(entry.path(), target)?;
        } else {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "unsupported asset type",
            ));
        }
    }
    Ok(())
}

struct Stage(PathBuf);
impl Drop for Stage {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn stage(root: &Path) -> io::Result<Stage> {
    for n in 0..100 {
        let path = root.join(format!(".site-write-{}-{n}", std::process::id()));
        match fs::create_dir(&path) {
            Ok(()) => return Ok(Stage(path)),
            Err(err) if err.kind() == io::ErrorKind::AlreadyExists => continue,
            Err(err) => return Err(err),
        }
    }
    Err(io::Error::new(
        io::ErrorKind::AlreadyExists,
        "no staging directory available",
    ))
}

pub fn write_site(root: &Path, files: &[(&str, &str)]) -> io::Result<()> {
    write_site_validated(root, files, |_| Ok(()))
}

/// Run validation against the staged output before replacing the current site.
pub fn write_site_validated(
    root: &Path,
    files: &[(&str, &str)],
    validate: impl FnOnce(&Path) -> io::Result<()>,
) -> io::Result<()> {
    let mut seen = HashSet::new();
    if files.len() > 1000
        || files
            .iter()
            .any(|(path, text)| !valid_path(path) || text.contains('\0') || !seen.insert(*path))
        || files.iter().any(|(path, _)| {
            path.match_indices('/')
                .any(|(i, _)| seen.contains(&path[..i]))
        })
    {
        return Err(io::Error::new(io::ErrorKind::InvalidInput, INVALID));
    }
    let dist = root.join("dist");
    ordinary_dir(&root.join("src"))?;
    ordinary_dir(&root.join("src/assets"))?;
    match fs::symlink_metadata(&dist) {
        Ok(meta) if !meta.is_dir() => {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "dist must be an ordinary directory",
            ));
        }
        Ok(_) => {}
        Err(err) if err.kind() == io::ErrorKind::NotFound => {}
        Err(err) => return Err(err),
    }
    let temp = stage(root)?;
    let output = temp.0.join("output");
    copy_tree(&root.join("src/assets"), &output.join("assets"))?;
    for (path, text) in files {
        let file = output.join(path);
        fs::create_dir_all(
            file.parent()
                .ok_or_else(|| io::Error::other("missing parent"))?,
        )?;
        // Generated files must not silently overwrite copied static assets.
        fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(file)?
            .write_all(text.as_bytes())?;
    }
    validate(&output)?;
    // Preserve the previous dist until every new file has been staged. Keep a
    // backup while swapping, and restore it if the final rename fails.
    let backup = temp.0.join("previous");
    let had_previous = dist.exists();
    if had_previous {
        fs::rename(&dist, &backup)?;
    }
    if let Err(err) = fs::rename(&output, &dist) {
        if had_previous {
            if let Err(restore) = fs::rename(&backup, &dist) {
                // Leave the backup on disk rather than delete the old site.
                let path = temp.0.clone();
                std::mem::forget(temp);
                return Err(io::Error::other(format!(
                    "{err}; restore failed: {restore}; backup: {}",
                    path.display()
                )));
            }
        }
        return Err(err);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_traversal_duplicates_conflicts_and_nul() {
        let root = stage(&std::env::temp_dir()).unwrap();
        fs::create_dir_all(root.0.join("src/assets")).unwrap();
        fs::create_dir(root.0.join("dist")).unwrap();
        fs::write(root.0.join("dist/keep.html"), "keep").unwrap();
        for files in [
            vec![("../outside", "bad")],
            vec![("a", "x"), ("a", "y")],
            vec![("a", "x"), ("a/b", "y")],
            vec![("a", "x\0y")],
            vec![("", "bad")],
        ] {
            assert!(write_site(&root.0, &files).is_err());
            assert_eq!(
                fs::read_to_string(root.0.join("dist/keep.html")).unwrap(),
                "keep"
            );
        }
        write_site(&root.0, &[("index.html", "教材🦀"), (".nojekyll", "")]).unwrap();
        assert_eq!(
            fs::read_to_string(root.0.join("dist/index.html")).unwrap(),
            "教材🦀"
        );
        assert_eq!(fs::read(root.0.join("dist/.nojekyll")).unwrap(), b"");
    }

    #[test]
    fn validation_failure_preserves_previous_output() {
        let root = stage(&std::env::temp_dir()).unwrap();
        fs::create_dir_all(root.0.join("src/assets")).unwrap();
        write_site(&root.0, &[("index.html", "old")]).unwrap();
        let result = write_site_validated(&root.0, &[("index.html", "new")], |output| {
            assert_eq!(fs::read_to_string(output.join("index.html"))?, "new");
            Err(io::Error::other("validation failed"))
        });
        assert!(result.is_err());
        assert_eq!(
            fs::read_to_string(root.0.join("dist/index.html")).unwrap(),
            "old"
        );
    }

    #[test]
    fn writes_nested_output_copies_binary_assets_and_removes_stale_files() {
        let root = stage(&std::env::temp_dir()).unwrap();
        fs::create_dir_all(root.0.join("src/assets/nested")).unwrap();
        fs::write(root.0.join("src/assets/nested/icon.bin"), [0, 255, 1]).unwrap();
        fs::create_dir(root.0.join("dist")).unwrap();
        fs::write(root.0.join("dist/stale.html"), "old").unwrap();
        write_site(
            &root.0,
            &[("chapters/a/index.html", "Rust"), (".nojekyll", "")],
        )
        .unwrap();
        assert_eq!(
            fs::read(root.0.join("dist/assets/nested/icon.bin")).unwrap(),
            [0, 255, 1]
        );
        assert_eq!(
            fs::read_to_string(root.0.join("dist/chapters/a/index.html")).unwrap(),
            "Rust"
        );
        assert!(!root.0.join("dist/stale.html").exists());
        // A collision must leave the last successful build intact.
        assert!(write_site(&root.0, &[("assets/nested/icon.bin", "collision")]).is_err());
        assert_eq!(
            fs::read(root.0.join("dist/assets/nested/icon.bin")).unwrap(),
            [0, 255, 1]
        );
        assert!(write_site(&root.0, &[("assets/nested", "collision")]).is_err());
        assert!(root.0.join("dist/chapters/a/index.html").is_file());
    }

    #[cfg(unix)]
    #[test]
    fn rejects_asset_and_dist_symlinks() {
        use std::os::unix::fs::symlink;
        let root = stage(&std::env::temp_dir()).unwrap();
        fs::create_dir_all(root.0.join("src/assets")).unwrap();
        fs::create_dir(root.0.join("outside")).unwrap();
        fs::write(root.0.join("outside/keep"), "untouched").unwrap();
        symlink(root.0.join("outside"), root.0.join("dist")).unwrap();
        assert!(write_site(&root.0, &[]).is_err());
        fs::remove_file(root.0.join("dist")).unwrap();
        symlink(root.0.join("outside"), root.0.join("src/assets/escape")).unwrap();
        assert!(write_site(&root.0, &[]).is_err());
        assert_eq!(
            fs::read_to_string(root.0.join("outside/keep")).unwrap(),
            "untouched"
        );
    }
}
