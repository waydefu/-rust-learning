//! Shared JSON string escaping for standalone JSON and HTML script data.
use std::fmt::Write as _;

/// Append one JSON string, preserving Unicode and escaping control characters.
pub fn write_string(out: &mut String, value: &str) {
    encode(out, value, false);
}

/// Append one JSON string safe inside an HTML script element.
pub fn write_script_string(out: &mut String, value: &str) {
    encode(out, value, true);
}

fn encode(out: &mut String, value: &str, script: bool) {
    out.push('"');
    for ch in value.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            '\u{08}' => out.push_str("\\b"),
            '\u{0c}' => out.push_str("\\f"),
            '<' if script => out.push_str("\\u003c"),
            c if c <= '\u{1f}' => {
                write!(out, "\\u{:04x}", c as u32).expect("String write");
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn script_and_standalone_escaping_are_distinct() {
        let mut plain = String::new();
        let mut script = String::new();
        write_string(&mut plain, "</script>🦀\n");
        write_script_string(&mut script, "</script>🦀\n");
        assert_eq!(plain, r#""</script>🦀\n""#);
        assert_eq!(script, r#""\u003c/script>🦀\n""#);
    }
}
