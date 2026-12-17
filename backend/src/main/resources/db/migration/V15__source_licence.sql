-- The open licence a publisher's content is under (e.g. CC BY 3.0), shown
-- with its stories. Licences such as Creative Commons require this notice
-- wherever the content is republished.

ALTER TABLE news_source
    ADD COLUMN licence_name VARCHAR(100),
    ADD COLUMN licence_url  VARCHAR(500);
