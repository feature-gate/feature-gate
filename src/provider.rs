use crate::error::FeatureGateError;
use crate::types::FeatureContext;
use async_trait::async_trait;

#[async_trait]
pub trait FeatureProvider: Send + Sync {
    fn is_initialized(&self) -> bool;
    async fn initialize(&self) -> Result<(), FeatureGateError>;
    fn is_enabled_blocking(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError>;
    fn are_enabled_blocking(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError>;
    fn get_config_blocking_raw(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError>;
    async fn is_enabled(
        &self,
        flag: &str,
        context: Option<FeatureContext>,
    ) -> Result<bool, FeatureGateError>;
    async fn are_enabled(
        &self,
        flags: &[&str],
        context: Option<FeatureContext>,
    ) -> Result<Vec<bool>, FeatureGateError>;
    async fn get_config_raw(
        &self,
        key: &str,
        context: Option<FeatureContext>,
    ) -> Result<Option<serde_json::Value>, FeatureGateError>;
    async fn shutdown(&self) -> Result<(), FeatureGateError> {
        Ok(())
    }
}
