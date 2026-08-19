import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

const prisma = new PrismaClient();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.STORAGE_BUCKET ?? "skill-files";
const supabase =
  supabaseUrl && serviceKey
    ? createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    : null;

const CATEGORIES = [
  { slug: "coding", name: "代码开发", icon: "💻" },
  { slug: "writing", name: "写作创作", icon: "✍️" },
  { slug: "research", name: "搜索研究", icon: "🔍" },
  { slug: "data", name: "数据分析", icon: "📊" },
  { slug: "productivity", name: "办公效率", icon: "⚡" },
];

const EXAMPLES = [
  {
    name: "code-review",
    description: "对代码改动进行结构化审查，输出风险点与改进建议。",
    license: "MIT",
    category: "coding",
    compatibility: ["Claude Code", "Cursor", "Codex CLI"],
    body: `# Code Review

## 用途
对一次代码改动（diff / PR）做结构化审查。

## 步骤
1. 阅读 diff，理解改动意图。
2. 按「正确性 → 安全性 → 可维护性 → 性能」顺序检查。
3. 输出结论：**阻塞问题**（必须修复）与 **建议**（可选优化）。

## 输出格式
- 风险点：描述 + 位置 + 修复建议
- 总体结论：通过 / 需修改 / 拒绝
`,
  },
  {
    name: "pdf-summarizer",
    description: "读取 PDF 并生成结构化的中文摘要。",
    license: "MIT",
    category: "research",
    compatibility: ["Claude.ai", "Claude Code"],
    body: `# PDF Summarizer

## 用途
将 PDF 文档提炼为结构化摘要。

## 步骤
1. 提取 PDF 文本。
2. 识别核心论点、关键数据与结论。
3. 生成：一句话总结、要点列表、关键术语。

## 注意
- 保留原始数据与引用页码。
- 无法确定的结论请标注「存疑」。
`,
  },
  {
    name: "blog-writer",
    description: "根据主题与要点生成结构清晰的中文博客文章。",
    license: "MIT",
    category: "writing",
    compatibility: ["Claude.ai", "Cursor"],
    body: `# Blog Writer

## 用途
把主题与要点扩展为结构化的博客文章。

## 步骤
1. 明确目标读者与语气。
2. 生成标题、导语、小节标题。
3. 逐节展开，使用示例与短段落。
4. 结尾给出行动建议或总结。

## 注意
- 中文输出，段落控制在 3-5 句。
- 事实性内容请标注来源。
`,
  },
];

function buildSkillMd(ex) {
  return `---\nname: ${ex.name}\ndescription: ${ex.description}\n---\n\n${ex.body.trim()}\n`;
}

async function ensureBucket() {
  if (!supabase) return;
  const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
  if (listErr) throw new Error(`listBuckets failed: ${listErr.message}`);
  if (!buckets?.some((b) => b.name === bucket)) {
    const { error } = await supabase.storage.createBucket(bucket, { public: false });
    if (error) throw new Error(`createBucket failed: ${error.message}`);
    console.log(`Created storage bucket "${bucket}"`);
  }
}

async function main() {
  await ensureBucket();

  const admin = await prisma.user.upsert({
    where: { email: "admin@aivalley.local" },
    update: { role: "ADMIN" },
    create: {
      email: "admin@aivalley.local",
      name: "AI Valley Admin",
      handle: "aivalley",
      role: "ADMIN",
    },
  });

  for (const c of CATEGORIES) {
    await prisma.tag.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon },
      create: { slug: c.slug, name: c.name, kind: "CATEGORY", icon: c.icon },
    });
  }

  for (const ex of EXAMPLES) {
    const slug = `aivalley/${ex.name}`;
    const version = "1.0.0";
    const skill = await prisma.skill.upsert({
      where: { slug },
      update: { description: ex.description, status: "PUBLISHED", publishedAt: new Date() },
      create: {
        ownerHandle: "aivalley",
        userId: admin.id,
        name: ex.name,
        slug,
        description: ex.description,
        license: ex.license,
        source: "MANUAL",
        status: "PUBLISHED",
        publishedAt: new Date(),
        metadata: {},
      },
    });

    let ver = await prisma.skillVersion.findUnique({
      where: { skillId_version: { skillId: skill.id, version } },
    });
    if (!ver) {
      ver = await prisma.skillVersion.create({
        data: {
          skillId: skill.id,
          version,
          body: ex.body,
          fileCount: 1,
          sizeBytes: Buffer.byteLength(buildSkillMd(ex), "utf8"),
        },
      });
      await prisma.skill.update({ where: { id: skill.id }, data: { latestVersionId: ver.id } });
    }

    // Upload the full SKILL.md to storage and record the file so the skill is downloadable.
    const skillMd = buildSkillMd(ex);
    const storageKey = `skills/aivalley/${ex.name}/${version}/SKILL.md`;
    if (supabase) {
      const { error } = await supabase.storage
        .from(bucket)
        .upload(storageKey, Buffer.from(skillMd, "utf8"), {
          contentType: "text/markdown",
          upsert: true,
        });
      if (error) console.warn(`storage upload failed for "${ex.name}": ${error.message}`);
    }
    const existingFile = await prisma.skillFile.findUnique({
      where: { versionId_path: { versionId: ver.id, path: "SKILL.md" } },
    });
    if (!existingFile) {
      await prisma.skillFile.create({
        data: {
          versionId: ver.id,
          path: "SKILL.md",
          contentType: "text/markdown",
          sizeBytes: Buffer.byteLength(skillMd, "utf8"),
          storageKey,
        },
      });
    }

    await prisma.compatibility.deleteMany({ where: { skillId: skill.id } });
    for (const agent of ex.compatibility) {
      await prisma.compatibility.create({ data: { skillId: skill.id, agent } });
    }

    await prisma.skill.update({
      where: { id: skill.id },
      data: { tags: { connect: [{ slug: ex.category }] } },
    });
  }

  console.log("Seed complete: 1 admin user, 5 categories, 3 downloadable example skills.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
