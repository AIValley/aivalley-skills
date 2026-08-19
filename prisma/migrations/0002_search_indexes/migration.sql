-- 全文/模糊搜索支持：pg_trgm 覆盖中英文子串匹配
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "Skill_name_trgm" ON "Skill" USING GIN ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Skill_description_trgm" ON "Skill" USING GIN ("description" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "Skill_ownerHandle_trgm" ON "Skill" USING GIN ("ownerHandle" gin_trgm_ops);
