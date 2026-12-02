-- Minimal seed for credit-logic integration testing. Throwaway local DB only.
INSERT INTO users (id, first_name, last_name, joid, password, email, phone, updated_at)
VALUES (1, 'Test', 'User', 'test-joid-1', 'x', 'test@example.com', '0000000000', now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO organizations (id, org_id, name, domain, category, industry, maintainer, created_by, updated_at)
VALUES (1, gen_random_uuid()::text, 'Test Org', 'test-org.example.com', 'STARTUP', 'Tech', 1, 1, now())
ON CONFLICT (id) DO NOTHING;

INSERT INTO organization_credits (id, organization_id, service_type, subscription_credits, booster_credits, consumed_credits, last_updated, created_at)
VALUES (1, 1, 'SCREENING', 1, 0, 0, now(), now())
ON CONFLICT (id) DO NOTHING;
