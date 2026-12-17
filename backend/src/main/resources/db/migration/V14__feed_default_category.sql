-- Most feeds send no <category> tags, so their articles appeared in no
-- category. A feed that is about one subject (e.g. BBC .../business/rss.xml)
-- can now name a default category for its articles (FR-027).

ALTER TABLE source_feed
    ADD COLUMN default_category_code VARCHAR(40) REFERENCES category (code);

ALTER TABLE article_category DROP CONSTRAINT article_category_assigned_by_check;
ALTER TABLE article_category ADD CONSTRAINT article_category_assigned_by_check
    CHECK (assigned_by IN ('PUBLISHER_MAPPING', 'FEED_DEFAULT', 'MANUAL'));

-- Labels the approved publishers send that had no rule yet (lower-cased, trimmed).
INSERT INTO category_mapping (publisher_category, category_id)
SELECT m.label, c.id
FROM (VALUES
    -- English
    ('uk news', 'world'), ('us news', 'world'), ('australia news', 'world'), ('europe', 'world'),
    ('asia', 'world'), ('middle east', 'world'), ('africa', 'world'), ('americas', 'world'),
    ('global development', 'world'), ('india news', 'national'),
    ('money', 'business'), ('industry', 'business'), ('companies', 'business'),
    ('culture', 'entertainment'), ('film', 'entertainment'), ('television & radio', 'entertainment'),
    ('art and design', 'entertainment'), ('books', 'entertainment'), ('stage', 'entertainment'),
    ('games', 'technology'), ('internet', 'technology'), ('artificial intelligence (ai)', 'technology'),
    ('society', 'lifestyle'), ('life and style', 'lifestyle'), ('food', 'lifestyle'), ('travel', 'lifestyle'),
    ('climate crisis', 'environment'), ('wildlife', 'environment'), ('energy', 'environment'),
    ('tennis', 'sports'), ('formula one', 'sports'), ('rugby union', 'sports'),
    ('nhs', 'health'), ('medical research', 'health'), ('space', 'science'),
    ('schools', 'education'), ('higher education', 'education'), ('universities', 'education'),
    -- Arabic
    ('اقتصاد', 'business'), ('الاقتصاد', 'business'), ('سياسة', 'politics'),
    ('رياضة', 'sports'), ('رياضة عالمية', 'sports'), ('رياضة عربية', 'sports'),
    ('صحة', 'health'), ('صحتك', 'health'), ('علوم', 'science'), ('تكنولوجيا', 'technology'),
    ('ثقافة', 'entertainment'), ('فن', 'entertainment'), ('بيئة', 'environment'),
    ('أوروبا', 'world'), ('العالم', 'world'), ('دولي', 'world'), ('أخبار العالم', 'world'),
    ('المشرق العربي', 'world'), ('شمال افريقيا', 'world'), ('الخليج', 'world'),
    -- Urdu
    ('کھیل', 'sports'), ('انٹر نیشنل', 'world'), ('دنیا', 'world'), ('انٹرٹینمنٹ', 'entertainment'),
    ('لائف اسٹائل', 'lifestyle'), ('صحت', 'health'), ('سائنس و ٹیکنالوجی', 'technology'),
    ('بزنس', 'business'), ('کاروبار', 'business'), ('پاکستان', 'national'), ('سیاست', 'politics'),
    -- Hindi
    ('देश', 'national'), ('भारत', 'national'), ('दुनिया', 'world'), ('विदेश', 'world'),
    ('खेल', 'sports'), ('कारोबार', 'business'), ('व्यापार', 'business'), ('मनोरंजन', 'entertainment'),
    ('राजनीति', 'politics'), ('स्वास्थ्य', 'health'), ('टेक्नोलॉजी', 'technology'), ('शिक्षा', 'education'),
    ('विज्ञान', 'science'), ('लाइफस्टाइल', 'lifestyle'), ('पर्यावरण', 'environment')
) AS m (label, code)
JOIN category c ON c.code = m.code
ON CONFLICT DO NOTHING;

-- Apply the new rules to articles already stored; later fetches keep them current.
INSERT INTO article_category (article_id, category_id, assigned_by)
SELECT DISTINCT a.id, m.category_id, 'PUBLISHER_MAPPING'
FROM article a
CROSS JOIN LATERAL unnest(a.publisher_categories) AS label
JOIN category_mapping m
  ON m.publisher_category = lower(btrim(label)) AND (m.source_id IS NULL OR m.source_id = a.source_id)
ON CONFLICT (article_id, category_id) DO NOTHING;
