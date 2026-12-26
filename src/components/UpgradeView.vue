<template>
  <a-config-provider :locale="componentLocale">
    <div class="upgrade-page">
      <header class="upgrade-header">
        <div class="upgrade-heading">
          <img src="/logo.png" alt="UIGF logo" />
          <div>
            <h1>UIGF Upgrader</h1>
            <p>{{ t("subtitle") }}</p>
          </div>
        </div>
        <div class="upgrade-header-actions">
          <a-button type="text" @click="toggleLocale">{{
            locale === "en" ? "中文" : "English"
          }}</a-button>
          <a-button type="secondary" @click="emit('back')">{{
            t("verify")
          }}</a-button>
        </div>
      </header>

      <main class="upgrade-main">
        <section class="upgrade-card upgrade-upload-card">
          <div class="upgrade-card-heading">
            <div>
              <h2>{{ t("uploadTitle") }}</h2>
              <p>
                {{ t("uploadHint") }}
              </p>
            </div>
            <span class="upgrade-version-badge"
              >{{ t("output") }} {{ outputVersion }}</span
            >
          </div>
          <a-upload
            class="upgrade-upload"
            draggable
            accept=".json,application/json"
            :show-file-list="false"
            :multiple="false"
            :custom-request="uploadFile"
          />
          <p v-if="fileName" class="upgrade-file-name">{{ fileName }}</p>
        </section>

        <section
          v-if="status !== 'idle'"
          class="upgrade-card upgrade-result-card"
        >
          <a-alert :type="alertType" :title="resultTitle">
            <template #default>
              <p v-if="errorMessage" class="upgrade-error">
                {{ errorMessage }}
              </p>
              <p v-else>{{ resultMessage }}</p>
              <div v-if="sourceVersion" class="upgrade-meta">
                <span>{{ t("source") }} {{ sourceVersion }}</span>
                <span>{{ t("output") }} {{ outputVersion }}</span>
              </div>
              <ul v-if="warnings.length" class="upgrade-warnings">
                <li v-for="warning in warnings" :key="warning">
                  {{ warning }}
                </li>
              </ul>
            </template>
            <template #action>
              <a-button
                v-if="outputJson"
                type="primary"
                @click="downloadResult"
                >{{ t("download") }}</a-button
              >
            </template>
          </a-alert>

          <div v-if="outputJson" class="upgrade-preview">
            <div class="upgrade-preview-heading">
              <h3>{{ t("preview") }}</h3>
              <span
                >{{ outputJson.length.toLocaleString() }}
                {{ t("characters") }}</span
              >
            </div>
            <pre>{{ previewJson }}</pre>
            <p v-if="previewTruncated" class="upgrade-preview-note">
              {{ t("previewTruncated") }}
            </p>
          </div>
        </section>
      </main>
    </div>
  </a-config-provider>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { RequestOption, UploadRequest } from "@arco-design/web-vue";
import enUS from "@arco-design/web-vue/es/locale/lang/en-us.js";
import zhCN from "@arco-design/web-vue/es/locale/lang/zh-cn.js";
import { detectAndUpgrade } from "../features/upgrade/adapter";

const emit = defineEmits<{ back: [] }>();

type Locale = "en" | "chs";
type MessageKey =
  | "subtitle"
  | "verify"
  | "uploadTitle"
  | "uploadHint"
  | "output"
  | "source"
  | "download"
  | "preview"
  | "characters"
  | "previewTruncated"
  | "reading"
  | "failed"
  | "warning"
  | "completed"
  | "processing"
  | "ready";

const locale = ref<Locale>(
  navigator.language.toLowerCase().startsWith("zh") ? "chs" : "en",
);
const messages: Record<Locale, Record<MessageKey, string>> = {
  en: {
    subtitle: "Convert legacy UIGF and SRGF exports to UIGF v4.2.",
    verify: "Schema Verify",
    uploadTitle: "Upgrade a JSON export",
    uploadHint:
      "Choose one export file. The original file stays on your device.",
    output: "Output",
    source: "Source",
    download: "Download JSON",
    preview: "Converted JSON",
    characters: "characters",
    previewTruncated:
      "Preview is truncated. The downloaded file contains the complete result.",
    reading: "Reading file",
    failed: "Upgrade failed",
    warning: "Upgrade completed with warnings",
    completed: "Upgrade completed",
    processing: "Validating and converting the export…",
    ready: "Your converted UIGF export is ready to download.",
  },
  chs: {
    subtitle: "将旧版 UIGF 和 SRGF 导出文件转换为 UIGF v4.2。",
    verify: "Schema Verify",
    uploadTitle: "升级 JSON 导出文件",
    uploadHint: "选择一个导出文件，原始文件只会在本机处理。",
    output: "输出",
    source: "来源",
    download: "下载 JSON",
    preview: "转换后的 JSON",
    characters: "字符",
    previewTruncated: "预览已截断，下载文件仍包含完整结果。",
    reading: "正在读取文件",
    failed: "升级失败",
    warning: "升级完成，但存在警告",
    completed: "升级完成",
    processing: "正在校验并转换导出文件…",
    ready: "转换后的 UIGF 文件已准备好下载。",
  },
};

function t(key: MessageKey): string {
  return messages[locale.value][key];
}

function toggleLocale(): void {
  locale.value = locale.value === "en" ? "chs" : "en";
}

const componentLocale = computed(() => (locale.value === "chs" ? zhCN : enUS));

const outputVersion = "v4.2";
const fileName = ref("");
const status = ref<"idle" | "processing" | "success" | "warning" | "error">(
  "idle",
);
const sourceVersion = ref<string>();
const warnings = ref<string[]>([]);
const errorMessage = ref("");
const outputJson = ref("");
const previewLimit = 100_000;
const previewTruncated = computed(() => outputJson.value.length > previewLimit);
const previewJson = computed(() => {
  if (!previewTruncated.value) return outputJson.value;
  const truncated = outputJson.value.slice(0, previewLimit);
  const lastLine = truncated.lastIndexOf("\n");
  return `${truncated.slice(0, lastLine > 0 ? lastLine : previewLimit)}\n…`;
});

let activeOperation = 0;

const alertType = computed(() => {
  if (status.value === "error") return "error" as const;
  if (status.value === "warning") return "warning" as const;
  if (status.value === "processing") return "info" as const;
  return "success" as const;
});

const resultTitle = computed(() => {
  if (status.value === "processing") return t("reading");
  if (status.value === "error") return t("failed");
  if (status.value === "warning") return t("warning");
  return t("completed");
});

const resultMessage = computed(() => {
  if (status.value === "processing") return t("processing");
  return t("ready");
});

async function processFile(file: File): Promise<void> {
  const operation = ++activeOperation;
  fileName.value = file.name;
  status.value = "processing";
  sourceVersion.value = undefined;
  warnings.value = [];
  errorMessage.value = "";
  outputJson.value = "";

  try {
    const text = await file.text();
    if (operation !== activeOperation) return;
    const result = await detectAndUpgrade(text);
    if (operation !== activeOperation) return;
    sourceVersion.value = result.sourceVersion;
    warnings.value = result.warnings;
    if (!result.ok || result.error || result.data === undefined) {
      status.value = "error";
      errorMessage.value = result.error || "The file could not be upgraded.";
      return;
    }
    outputJson.value = JSON.stringify(result.data, null, 2);
    status.value = warnings.value.length ? "warning" : "success";
  } catch (error) {
    if (operation !== activeOperation) return;
    status.value = "error";
    errorMessage.value = error instanceof Error ? error.message : String(error);
  }
}

function uploadFile(option: RequestOption): UploadRequest {
  const file = option.fileItem.file;
  if (!file) {
    option.onError();
    return {};
  }
  if (!file.name.toLowerCase().endsWith(".json")) {
    activeOperation++;
    fileName.value = file.name;
    sourceVersion.value = undefined;
    warnings.value = [];
    outputJson.value = "";
    status.value = "error";
    errorMessage.value = "Please choose a JSON file.";
    option.onError();
    return {};
  }
  void processFile(file).then(
    () => option.onSuccess(),
    () => option.onError(),
  );
  return {};
}

function downloadResult(): void {
  if (!outputJson.value) return;
  const blob = new Blob([outputJson.value], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `UIGF-Upgrader-${Date.now()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
</script>

<style scoped>
.upgrade-page {
  min-height: 100vh;
  padding: 24px clamp(16px, 4vw, 56px) 48px;
  color: #1d2129;
  background: linear-gradient(180deg, #f6f8fb 0%, #ffffff 65%);
  box-sizing: border-box;
}

.upgrade-header,
.upgrade-main {
  width: min(980px, 100%);
  margin: 0 auto;
}

.upgrade-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 28px;
}

.upgrade-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.upgrade-heading {
  display: flex;
  align-items: center;
  gap: 14px;
}

.upgrade-heading img {
  width: 48px;
  height: 48px;
  border: 1px solid #e5e6eb;
  border-radius: 12px;
}

h1,
h2,
h3,
p {
  margin: 0;
}

.upgrade-heading h1 {
  font-size: clamp(24px, 4vw, 34px);
  line-height: 1.1;
}

.upgrade-heading p,
.upgrade-card-heading p {
  margin-top: 6px;
  color: #86909c;
}

.upgrade-main {
  display: grid;
  gap: 16px;
}

.upgrade-card {
  padding: clamp(18px, 3vw, 28px);
  border: 1px solid #e5e6eb;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 12px 34px rgba(29, 33, 41, 0.06);
}

.upgrade-card-heading,
.upgrade-preview-heading {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.upgrade-card-heading h2 {
  font-size: 20px;
}

.upgrade-version-badge {
  flex: 0 0 auto;
  padding: 5px 10px;
  border-radius: 999px;
  color: #165dff;
  background: #e8f3ff;
  font-size: 12px;
  font-weight: 700;
}

.upgrade-upload :deep(.arco-upload-drag) {
  min-height: 160px;
  border-radius: 12px;
}

.upgrade-file-name {
  margin-top: 12px;
  color: #4e5969;
  font-size: 13px;
  overflow-wrap: anywhere;
}

.upgrade-result-card :deep(.arco-alert) {
  border-radius: 12px;
}

.upgrade-error {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.upgrade-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin-top: 12px;
  color: #4e5969;
  font-size: 13px;
}

.upgrade-warnings {
  margin: 12px 0 0;
  padding-left: 20px;
}

.upgrade-preview {
  margin-top: 20px;
}

.upgrade-preview-heading {
  margin-bottom: 8px;
  color: #4e5969;
}

.upgrade-preview-heading h3 {
  color: #1d2129;
  font-size: 16px;
}

.upgrade-preview-heading span {
  font-size: 12px;
}

.upgrade-preview pre {
  max-height: 420px;
  margin: 0;
  padding: 16px;
  border: 1px solid #e5e6eb;
  border-radius: 10px;
  color: #1d2129;
  background: #f7f8fa;
  font-size: 12px;
  line-height: 1.55;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.upgrade-preview-note {
  margin-top: 8px;
  color: #86909c;
  font-size: 12px;
}

@media (max-width: 640px) {
  .upgrade-header,
  .upgrade-card-heading,
  .upgrade-preview-heading {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
