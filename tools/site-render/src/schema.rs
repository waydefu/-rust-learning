//! Strict JSON boundary: validate types once, then use named Rust fields.
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub(super) const CHAPTER_COUNT: usize = 21;
pub(super) const RESOURCE_COUNT: usize = 8;

fn valid_ids<'a>(ids: impl IntoIterator<Item = &'a str>, prefix: &str, count: usize) -> bool {
    let mut ids = ids.into_iter();
    (1..=count).all(|i| ids.next().is_some_and(|id| id == format!("{prefix}{i:02}")))
        && ids.next().is_none()
}

pub(super) fn valid_chapter_ids<'a>(ids: impl IntoIterator<Item = &'a str>) -> bool {
    valid_ids(ids, "", CHAPTER_COUNT)
}

pub(super) fn valid_resource_ids<'a>(ids: impl IntoIterator<Item = &'a str>) -> bool {
    valid_ids(ids, "A", RESOURCE_COUNT)
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct CatalogEntry {
    pub id: String,
    pub slug: String,
    pub path: String,
    pub title: String,
    pub description: String,
    pub group: String,
    pub source: Source,
    #[serde(rename = "review")]
    pub _review: Review,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub(super) enum Review {
    Expanded,
    Migrated,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct Source {
    pub id: String,
    pub modified: String,
    #[serde(rename = "paragraphs")]
    pub _paragraphs: usize,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub(super) struct SiteData {
    pub icons: BTreeMap<String, String>,
    pub stages: Vec<Stage>,
    pub ownership_steps: [OwnershipStep; 4],
    pub flows: BTreeMap<String, Flow>,
    pub quizzes: BTreeMap<String, Quiz>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct Stage {
    pub id: String,
    pub title: String,
    pub icon: String,
    pub description: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct OwnershipStep {
    pub code: String,
    pub source: String,
    pub target: String,
    pub owner: Option<String>,
    pub borrowed: Option<bool>,
    pub message: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct Flow {
    pub title: String,
    pub nodes: Vec<String>,
    pub caption: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct Quiz {
    pub prompt: String,
    pub choices: Vec<String>,
    pub answer: usize,
    pub explanation: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct SearchEntry {
    pub title: String,
    pub id: String,
    pub description: String,
    pub href: String,
    pub text: String,
    pub headings: Vec<SearchHeading>,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub(super) struct SearchHeading {
    pub id: String,
    pub label: String,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub(super) struct RenderReport {
    // Preserve the historical canonical JSON key order.
    pub highlight: HighlightReport,
    pub layout: String,
    pub markdown: Vec<MarkdownReport>,
    pub pages: usize,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub(super) struct MarkdownReport {
    pub reason: String,
    pub renderer: String,
    pub slug: String,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub(super) struct HighlightReport {
    pub by_language: BTreeMap<String, LanguageCount>,
    pub fallback: usize,
    pub native: usize,
    pub renderer: String,
    pub total: usize,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub(super) struct LanguageCount {
    pub native: usize,
    pub total: usize,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn course_ids_require_exact_order_and_padding() {
        assert!(valid_ids(["01", "02"], "", 2));
        assert!(!valid_ids(["1", "02"], "", 2));
        assert!(!valid_ids(["02", "01"], "", 2));
        assert!(!valid_ids(["01"], "", 2));
        assert!(!valid_ids(["01", "02", "03"], "", 2));
        assert!(valid_ids(["A01", "A02"], "A", 2));
        assert!(!valid_ids(["A01", "02"], "A", 2));
    }

    #[test]
    fn schema_rejects_wrong_types_and_unknown_fields() {
        assert!(
            serde_json::from_str::<Quiz>(
                r#"{"prompt":"Q","choices":["A"],"answer":"0","explanation":"E"}"#
            )
            .is_err()
        );
        assert!(
            serde_json::from_str::<Quiz>(
                r#"{"prompt":"Q","choices":["A"],"answer":0,"explanation":"E","typo":true}"#
            )
            .is_err()
        );
        assert!(
            serde_json::from_str::<Quiz>(
                r#"{"prompt":"Q","choices":["A"],"answer":0,"explanation":"E"}"#
            )
            .is_ok()
        );
    }
}
