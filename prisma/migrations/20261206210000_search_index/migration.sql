-- Full-text search index for the catalogue
CREATE INDEX IF NOT EXISTS "Product_search_fts_idx" ON "Product" USING GIN (to_tsvector('english', coalesce("searchText", '')));
-- Guard against negative stock at the database level
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_nonnegative" CHECK ("onHand" >= 0 AND "reserved" >= 0 AND "reserved" <= "onHand");
