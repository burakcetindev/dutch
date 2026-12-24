-- Correct only lesson rows introduced by the early situation-pack editions.
-- Keep IDs and review history when a subject pronoun belongs to the whole phrase.
WITH corrections(old_word,new_word) AS (VALUES
 ('gaat goed','het gaat goed'),('weg vragen','de weg vragen'),
 ('maakt niet uit','het maakt niet uit'),('is gelukt','het is gelukt'),
 ('komt goed','het komt goed'),('hangt ervan af','het hangt ervan af'),
 ('is de moeite waard','het is de moeite waard')
)
UPDATE vocabulary v SET dutch=c.new_word,article=NULL,pos='expression',updated_at=clock_timestamp()
FROM corrections c WHERE v.dutch=c.old_word AND v.id LIKE 'situations-%'
AND v.source->>'id'='woord-situations-1'
AND NOT EXISTS(SELECT 1 FROM vocabulary other WHERE lower(other.dutch)=lower(c.new_word));
-- Weather subject 'het' and the phrase 'het liefst' are not noun gender markers.
-- Existing dictionary entries retain their translation, notes, personal overrides and history.
UPDATE vocabulary SET
 article=CASE WHEN dutch='liefst' AND article='het' THEN NULL ELSE article END,
 example_nl=CASE WHEN example_nl=usage->'example'->>'nl' AND example_en=usage->'example'->>'en' THEN '' ELSE example_nl END,
 example_en=CASE WHEN example_nl=usage->'example'->>'nl' AND example_en=usage->'example'->>'en' THEN '' ELSE example_en END,
 usage=NULL,updated_at=clock_timestamp()
WHERE dutch IN ('regent','liefst') AND pack_id='lexicon'
AND usage->>'situation' IN ('Before leaving home','Choosing dinner')
AND (usage->>'edition')::integer <= 3 AND usage->'personalExample' IS NULL;
