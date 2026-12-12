//! Callsign heuristics for spotting military traffic in civilian ADS-B feeds.
//!
//! This is an original ruleset — no callsign pattern data was copied from
//! upstream projects. Users can extend it via `military_patterns` in config.

use anyhow::Result;
use atlas_core::config::Config;
use regex::Regex;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct MilMatch {
    pub operator: String,
    pub kind: String,
}

struct Rule {
    re: Regex,
    operator: String,
    kind: String,
}

pub struct Classifier {
    rules: Vec<Rule>,
}

impl Classifier {
    /// Build the classifier from built-in rules plus any user patterns.
    pub fn with_config(cfg: &Config) -> Result<Self> {
        let mut rules = vec![
            built(r"^RCH", "USAF Air Mobility", "transport"),
            built(r"^REACH", "USAF Air Mobility", "transport"),
            built(r"^EVAC", "USAF Air Mobility", "medical evacuation"),
            built(r"^AF1|^AF2|^EXEC|^SPAR|^AIR FORCE ONE", "USAF Executive", "vip transport"),
            built(r"^NAVY|^USN|^MARPA", "US Navy", "patrol"),
            built(r"^COAST|^USCG", "US Coast Guard", "patrol"),
            built(r"^MRT", "RAF Air-to-Air Refueling", "tanker"),
            built(r"^TALLYHO|^RATE|^DOMINATOR", "Military ATC", "control"),
        ];
        for p in &cfg.military_patterns {
            let re = Regex::new(&format!("(?i){}", p.regex))?;
            rules.push(Rule {
                re,
                operator: p.operator.clone(),
                kind: p.kind.clone(),
            });
        }
        Ok(Self { rules })
    }

    /// Classify a callsign, if it matches any rule (case-insensitive).
    pub fn classify(&self, callsign: &str) -> Option<MilMatch> {
        let cs = callsign.trim().to_uppercase();
        if cs.is_empty() {
            return None;
        }
        for rule in &self.rules {
            if rule.re.is_match(&cs) {
                return Some(MilMatch {
                    operator: rule.operator.clone(),
                    kind: rule.kind.clone(),
                });
            }
        }
        for kw in ["AIR FORCE", "AIRFORCE", "MILITARY", "ARMY", "NAVY"] {
            if cs.contains(kw) {
                return Some(MilMatch {
                    operator: kw.to_string(),
                    kind: "military".into(),
                });
            }
        }
        None
    }
}

fn built(pattern: &str, operator: &str, kind: &str) -> Rule {
    Rule {
        re: Regex::new(&format!("(?i){}", pattern)).expect("valid built-in regex"),
        operator: operator.into(),
        kind: kind.into(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_common_callsigns() {
        let cfg = Config::default();
        let c = Classifier::with_config(&cfg).unwrap();
        assert!(c.classify("RCH123").is_some());
        assert!(c.classify("AF1").is_some());
        assert!(c.classify("N942AT").is_none());
        assert!(c.classify("BAW123").is_none());
    }
}
