use std::collections::HashMap;

#[derive(Clone, Debug, Default)]
pub struct FeatureContext {
    pub environment: Option<String>,
    pub ip: Option<String>,
    pub properties: Option<HashMap<String, String>>,
    pub session_id: Option<String>,
    pub user_id: Option<String>,
}

impl FeatureContext {
    pub fn builder() -> FeatureContextBuilder {
        FeatureContextBuilder::default()
    }
}

#[derive(Default)]
pub struct FeatureContextBuilder {
    environment: Option<String>,
    ip: Option<String>,
    properties: Option<HashMap<String, String>>,
    session_id: Option<String>,
    user_id: Option<String>,
}

impl FeatureContextBuilder {
    pub fn environment(mut self, v: impl Into<String>) -> Self {
        self.environment = Some(v.into());
        self
    }
    pub fn ip(mut self, v: impl Into<String>) -> Self {
        self.ip = Some(v.into());
        self
    }
    pub fn user_id(mut self, v: impl Into<String>) -> Self {
        self.user_id = Some(v.into());
        self
    }
    pub fn session_id(mut self, v: impl Into<String>) -> Self {
        self.session_id = Some(v.into());
        self
    }
    pub fn properties(mut self, v: HashMap<String, String>) -> Self {
        self.properties = Some(v);
        self
    }

    pub fn build(self) -> FeatureContext {
        FeatureContext {
            environment: self.environment,
            ip: self.ip,
            properties: self.properties,
            session_id: self.session_id,
            user_id: self.user_id,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_context_has_no_fields_set() {
        let ctx = FeatureContext::default();
        assert!(ctx.environment.is_none());
        assert!(ctx.ip.is_none());
        assert!(ctx.properties.is_none());
        assert!(ctx.session_id.is_none());
        assert!(ctx.user_id.is_none());
    }

    #[test]
    fn builder_with_no_calls_matches_default() {
        let ctx = FeatureContext::builder().build();
        assert!(ctx.user_id.is_none());
    }

    #[test]
    fn builder_sets_all_fields() {
        let mut props = HashMap::new();
        props.insert("plan".to_string(), "pro".to_string());

        let ctx = FeatureContext::builder()
            .environment("staging")
            .ip("127.0.0.1")
            .user_id("user-1")
            .session_id("session-1")
            .properties(props.clone())
            .build();

        assert_eq!(ctx.environment, Some("staging".to_string()));
        assert_eq!(ctx.ip, Some("127.0.0.1".to_string()));
        assert_eq!(ctx.user_id, Some("user-1".to_string()));
        assert_eq!(ctx.session_id, Some("session-1".to_string()));
        assert_eq!(ctx.properties, Some(props));
    }

    #[test]
    fn builder_accepts_empty_string_values() {
        let ctx = FeatureContext::builder().user_id("").ip("").build();
        assert_eq!(ctx.user_id, Some(String::new()));
        assert_eq!(ctx.ip, Some(String::new()));
    }

    #[test]
    fn builder_with_empty_properties_map() {
        let ctx = FeatureContext::builder().properties(HashMap::new()).build();
        assert_eq!(ctx.properties, Some(HashMap::new()));
    }

    #[test]
    fn builder_last_call_wins_when_field_set_twice() {
        let ctx = FeatureContext::builder()
            .user_id("first")
            .user_id("second")
            .build();
        assert_eq!(ctx.user_id, Some("second".to_string()));
    }

    #[test]
    fn clone_produces_equal_but_independent_context() {
        let ctx = FeatureContext::builder().user_id("user-1").build();
        let cloned = ctx.clone();
        assert_eq!(cloned.user_id, ctx.user_id);
    }
}
