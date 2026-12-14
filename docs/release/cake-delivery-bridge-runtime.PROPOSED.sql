-- REVIEWED PLAN ONLY. Apply after 012_delivery_callback_receipts.sql,
-- 013_delivery_dispatch_tracking.sql and delivery-source-quote-schema.PROPOSED.sql
-- ONLY on the verified nonprimary Cake QA branch. No existing rows are rewritten.
-- Provision cc_delivery_bridge with a provider-generated password first; this
-- script never creates, prints or assigns any password.
DO $$ BEGIN
 IF current_database()<>'neondb' THEN RAISE EXCEPTION 'Wrong Cake QA database'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='cc_delivery_bridge' AND rolcanlogin AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls)) THEN RAISE EXCEPTION 'Restricted delivery bridge role required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='cc_worker' AND NOT(rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls)) THEN RAISE EXCEPTION 'Restricted app role required'; END IF;
END $$;
GRANT USAGE ON SCHEMA public TO cc_delivery_bridge;
-- Undo possible broad default grants on these new tables before the explicit
-- minimal grants below. The existing app role's core-table grants stay intact.
REVOKE ALL ON cc_delivery_quotes,cc_delivery_events,cc_delivery_state,cc_delivery_dispatches FROM cc_worker;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM cc_delivery_bridge;
ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public REVOKE SELECT ON TABLES FROM cc_delivery_bridge;
-- Existing PUBLIC RLS expressions read cc_admins; SELECT still yields no rows
-- for the bridge empty app subject and grants no membership modification.
GRANT SELECT ON cc_admins TO cc_delivery_bridge;
GRANT SELECT ON cc_orders,cc_shops,cc_delivery_quotes,cc_delivery_dispatches,cc_delivery_state,cc_delivery_events TO cc_delivery_bridge;
GRANT INSERT ON cc_delivery_events,cc_delivery_state,cc_notifications TO cc_delivery_bridge;
GRANT UPDATE ON cc_delivery_state TO cc_delivery_bridge;
GRANT SELECT ON cc_delivery_dispatches,cc_delivery_state,cc_delivery_quotes TO cc_worker;
GRANT INSERT ON cc_delivery_dispatches TO cc_worker;
CREATE POLICY cc_bridge_order_read ON cc_orders FOR SELECT TO cc_delivery_bridge USING(test_order=true AND fulfillment_type='delivery');
CREATE POLICY cc_bridge_quote_read ON cc_delivery_quotes FOR SELECT TO cc_delivery_bridge USING(EXISTS(SELECT 1 FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id WHERE o.id=cc_delivery_quotes.order_id AND o.test_order=true AND o.fulfillment_type='delivery' AND s.approved=true));
CREATE POLICY cc_quote_owner_read ON cc_delivery_quotes FOR SELECT TO cc_worker USING(EXISTS(SELECT 1 FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id WHERE o.id=cc_delivery_quotes.order_id AND s.owner_subject=NULLIF(current_setting('app.current_subject',true),'')));
CREATE POLICY cc_bridge_dispatch_read ON cc_delivery_dispatches FOR SELECT TO cc_delivery_bridge USING(EXISTS(SELECT 1 FROM cc_orders o WHERE o.id=cc_delivery_dispatches.order_id AND o.test_order=true AND o.fulfillment_type='delivery'));
CREATE POLICY cc_bridge_event_read ON cc_delivery_events FOR SELECT TO cc_delivery_bridge USING(EXISTS(SELECT 1 FROM cc_orders o WHERE o.id=cc_delivery_events.order_id AND o.test_order=true AND o.fulfillment_type='delivery'));
CREATE POLICY cc_bridge_event_insert ON cc_delivery_events FOR INSERT TO cc_delivery_bridge WITH CHECK(EXISTS(SELECT 1 FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id WHERE o.id=cc_delivery_events.order_id AND o.test_order=true AND o.fulfillment_type='delivery' AND s.approved=true));
CREATE POLICY cc_bridge_state_read ON cc_delivery_state FOR SELECT TO cc_delivery_bridge USING(EXISTS(SELECT 1 FROM cc_orders o WHERE o.id=cc_delivery_state.order_id AND o.test_order=true AND o.fulfillment_type='delivery'));
CREATE POLICY cc_bridge_state_insert ON cc_delivery_state FOR INSERT TO cc_delivery_bridge WITH CHECK(EXISTS(SELECT 1 FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id WHERE o.id=cc_delivery_state.order_id AND o.test_order=true AND o.fulfillment_type='delivery' AND s.approved=true));
CREATE POLICY cc_bridge_state_update ON cc_delivery_state FOR UPDATE TO cc_delivery_bridge USING(EXISTS(SELECT 1 FROM cc_orders o WHERE o.id=cc_delivery_state.order_id AND o.test_order=true AND o.fulfillment_type='delivery')) WITH CHECK(EXISTS(SELECT 1 FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id WHERE o.id=cc_delivery_state.order_id AND o.test_order=true AND o.fulfillment_type='delivery' AND s.approved=true));
CREATE POLICY cc_bridge_delivery_notification ON cc_notifications FOR INSERT TO cc_delivery_bridge WITH CHECK(kind='order_status' AND title='Delivery update' AND body IN ('Delivery queued: awaiting courier assignment.','Delivery status: searching','Delivery status: assigned','Delivery status: ready','Delivery status: collected','Delivery status: enroute','Delivery status: delivered','Delivery status: cancelled','Delivery status: failed') AND EXISTS(SELECT 1 FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id WHERE o.id=cc_notifications.order_id AND o.test_order=true AND o.fulfillment_type='delivery' AND s.approved=true AND cc_notifications.recipient_subject IN (o.customer_subject,s.owner_subject)));
-- Dispatch acknowledges both existing recipients in the same transaction. The
-- actor must own this approved synthetic order and its pinned dispatch must exist.
CREATE POLICY cc_owner_delivery_notification ON cc_notifications FOR INSERT TO cc_worker WITH CHECK(kind='order_status' AND title='Delivery update' AND body IN ('Delivery queued: awaiting courier assignment.','Delivery status: searching','Delivery status: assigned','Delivery status: ready','Delivery status: collected','Delivery status: enroute','Delivery status: delivered','Delivery status: cancelled','Delivery status: failed') AND EXISTS(SELECT 1 FROM cc_orders o JOIN cc_shops s ON s.id=o.shop_id JOIN cc_delivery_dispatches d ON d.order_id=o.id WHERE o.id=cc_notifications.order_id AND o.test_order=true AND o.fulfillment_type='delivery' AND s.approved=true AND s.owner_subject=NULLIF(current_setting('app.current_subject',true),'') AND cc_notifications.recipient_subject IN (o.customer_subject,s.owner_subject)));
-- No DELETE/TRUNCATE/financial/order-update grants and no quote INSERT/UPDATE.
-- Rollback preserves data: disable feature flags; revoke these bridge grants
-- and its LOGIN through reviewed role management. Never drop populated tables.
