-- ============================================
-- Migration 003: Performance Indexes
-- ============================================

BEGIN;

-- High-traffic ad-serve index range scans
CREATE INDEX IF NOT EXISTS idx_impressions_campaign_timestamp ON impressions (campaign_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_clicks_campaign_timestamp ON clicks (campaign_id, timestamp);

-- Advertiser and creative lookups
CREATE INDEX IF NOT EXISTS idx_campaigns_advertiser_status ON campaigns (advertiser_id, status);
CREATE INDEX IF NOT EXISTS idx_ad_creatives_campaign_status ON ad_creatives (campaign_id, status);

-- Publisher website lookups
CREATE INDEX IF NOT EXISTS idx_websites_publisher_status ON websites (publisher_id, status);

COMMIT;
