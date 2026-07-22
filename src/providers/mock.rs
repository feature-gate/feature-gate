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

    fn is_enabled_sync(
        &self,
        flag: &str,
        _context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        Ok(*self.flags.get(flag).unwrap_or(&false))
    }

    fn are_enabled_sync(
        &self,
        flags: &[&str],
        _context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        Ok(flags
            .iter()
            .map(|flag| *self.flags.get(*flag).unwrap_or(&false))
            .collect())
    }

    fn get_config_sync_raw(
        &self,
        key: &str,
        _context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        Ok(self.configs.get(key).cloned())
    }

    async fn is_enabled(
        &self,
        flag: &str,
        _context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError> {
        Ok(*self.flags.get(flag).unwrap_or(&false))
    }

    async fn are_enabled(
        &self,
        flags: &[&str],
        _context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError> {
        Ok(flags
            .iter()
            .map(|f| *self.flags.get(*f).unwrap_or(&false))
            .collect())
    }

    async fn get_config_raw(
        &self,
        key: &str,
        _context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError> {
        Ok(self.configs.get(key).cloned())
    }
}
