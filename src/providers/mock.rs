use crate::error::FeatureGateError;
use crate::provider::FeatureProvider;
use crate::types::FeatureContext;
use async_trait::async_trait;
use std::collections::HashMap;

pub struct MockProvider {
    flags: HashMap<String, bool>,
    configs: HashMap<String, serde_json::Value>,
}

impl MockProvider {
    pub fn builder() -> MockProviderBuilder {
        MockProviderBuilder::default()
    }
}

#[derive(Default)]
pub struct MockProviderBuilder {
    flags: HashMap<String, bool>,
    configs: HashMap<String, serde_json::Value>,
}

impl MockProviderBuilder {
    pub fn set_flag(mut self, name: impl Into<String>, value: bool) -> Self {
        self.flags.insert(name.into(), value);
        self
    }

    pub fn set_config(mut self, key: impl Into<String>, value: serde_json::Value) -> Self {
        self.configs.insert(key.into(), value);
        self
    }

    pub async fn build_and_init(self) -> Result<MockProvider, FeatureGateError> {
        Ok(MockProvider {
            flags: self.flags,
            configs: self.configs,
        })
    }
}

#[async_trait]
impl FeatureProvider for MockProvider {
    fn is_initialized(&self) -> bool {
        true
    }

    async fn initialize(&self) -> Result<(), FeatureGateError> {
        Ok(())
    }

    fn is_enabled_blocking(
        &self,
        flag: &str,
        _context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        Ok(*self.flags.get(flag).unwrap_or(&false))
    }

    fn are_enabled_blocking(
        &self,
        flags: &[&str],
        _context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        Ok(flags
            .iter()
            .map(|flag| *self.flags.get(*flag).unwrap_or(&false))
            .collect())
    }

    fn get_config_blocking_raw(
        &self,
        key: &str,
        _context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        Ok(self.configs.get(key).cloned())
    }

    async fn is_enabled(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        self.is_enabled_blocking(flag, context)
    }

    async fn are_enabled(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        self.are_enabled_blocking(flags, context)
    }

    async fn get_config_raw(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        self.get_config_blocking_raw(key, context)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    mod builder {
        use super::*;

        #[tokio::test]
        async fn builds_with_no_flags_or_configs() {
            let provider = MockProvider::builder().build_and_init().await.unwrap();
            assert_eq!(provider.is_enabled_blocking("anything", None), Ok(false));
        }

        #[tokio::test]
        async fn set_flag_is_returned_by_is_enabled_blocking() {
            let provider = MockProvider::builder()
                .set_flag("on", true)
                .set_flag("off", false)
                .build_and_init()
                .await
                .unwrap();
            assert_eq!(provider.is_enabled_blocking("on", None), Ok(true));
            assert_eq!(provider.is_enabled_blocking("off", None), Ok(false));
        }

        #[tokio::test]
        async fn set_config_is_returned_by_get_config_blocking_raw() {
            let provider = MockProvider::builder()
                .set_config("limits", serde_json::json!({ "max": 10 }))
                .build_and_init()
                .await
                .unwrap();
            assert_eq!(
                provider.get_config_blocking_raw("limits", None),
                Ok(Some(serde_json::json!({ "max": 10 })))
            );
        }

        #[tokio::test]
        async fn later_call_overwrites_earlier_value_for_same_key() {
            let provider = MockProvider::builder()
                .set_flag("flag", true)
                .set_flag("flag", false)
                .build_and_init()
                .await
                .unwrap();
            assert_eq!(provider.is_enabled_blocking("flag", None), Ok(false));
        }
    }

    mod is_enabled_blocking {
        use super::*;

        #[tokio::test]
        async fn defaults_to_false_for_unknown_flag() {
            let provider = MockProvider::builder().build_and_init().await.unwrap();
            assert_eq!(provider.is_enabled_blocking("unknown", None), Ok(false));
        }

        #[tokio::test]
        async fn ignores_context() {
            let provider = MockProvider::builder()
                .set_flag("flag", true)
                .build_and_init()
                .await
                .unwrap();
            let ctx = FeatureContext::builder().user_id("user-1").build();
            assert_eq!(provider.is_enabled_blocking("flag", Some(ctx)), Ok(true));
        }
    }

    mod are_enabled_blocking {
        use super::*;

        #[tokio::test]
        async fn returns_empty_vec_for_empty_input() {
            let provider = MockProvider::builder().build_and_init().await.unwrap();
            assert_eq!(provider.are_enabled_blocking(&[], None), Ok(vec![]));
        }

        #[tokio::test]
        async fn returns_mixed_results_for_known_and_unknown_flags() {
            let provider = MockProvider::builder()
                .set_flag("known", true)
                .build_and_init()
                .await
                .unwrap();
            let result = provider.are_enabled_blocking(&["known", "unknown"], None);
            assert_eq!(result, Ok(vec![true, false]));
        }

        #[tokio::test]
        async fn preserves_duplicate_flag_order() {
            let provider = MockProvider::builder()
                .set_flag("flag", true)
                .build_and_init()
                .await
                .unwrap();
            let result = provider.are_enabled_blocking(&["flag", "flag"], None);
            assert_eq!(result, Ok(vec![true, true]));
        }
    }

    mod get_config_blocking_raw {
        use super::*;

        #[tokio::test]
        async fn returns_none_for_unknown_key() {
            let provider = MockProvider::builder().build_and_init().await.unwrap();
            assert_eq!(provider.get_config_blocking_raw("missing", None), Ok(None));
        }
    }

    mod async_variants {
        use super::*;

        #[tokio::test]
        async fn is_enabled_matches_blocking_result() {
            let provider = MockProvider::builder()
                .set_flag("flag", true)
                .build_and_init()
                .await
                .unwrap();
            assert_eq!(provider.is_enabled("flag", None).await, Ok(true));
        }

        #[tokio::test]
        async fn are_enabled_matches_blocking_result() {
            let provider = MockProvider::builder()
                .set_flag("flag", true)
                .build_and_init()
                .await
                .unwrap();
            assert_eq!(
                provider.are_enabled(&["flag", "other"], None).await,
                Ok(vec![true, false])
            );
        }

        #[tokio::test]
        async fn get_config_raw_matches_blocking_result() {
            let provider = MockProvider::builder()
                .set_config("key", serde_json::json!(42))
                .build_and_init()
                .await
                .unwrap();
            assert_eq!(
                provider.get_config_raw("key", None).await,
                Ok(Some(serde_json::json!(42)))
            );
        }

        #[tokio::test]
        async fn initialize_and_is_initialized_report_ready() {
            let provider = MockProvider::builder().build_and_init().await.unwrap();
            assert!(provider.is_initialized());
            assert_eq!(provider.initialize().await, Ok(()));
        }

        #[tokio::test]
        async fn shutdown_uses_default_ok_impl() {
            let provider = MockProvider::builder().build_and_init().await.unwrap();
            assert_eq!(provider.shutdown().await, Ok(()));
        }
    }
}
