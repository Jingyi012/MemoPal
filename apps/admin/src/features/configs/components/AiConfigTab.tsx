import creditDefaults from '../../../../../../shared/monetization/credits.json';
import { Alert, Button, Space, Tabs } from "antd";
import ConfigEditorForm from "../../../components/ConfigEditorForm";
import { normalizeTextSettings } from "../utils/normalizeTextSettings";
import { useConfigEditor } from "../../../hooks/useConfigEditor";

const textDefaults = {
  provider: "template", model: "",
  endpoint: "", apiKey: "",
  batchSize: 12, maxConcurrentRequests: 2, timeoutSeconds: 45,
  maxOutputTokens: 2048, reasoningEnabled: false,
};
const imageDefaults = {
  provider: "gemini", model: "", apiKey: "",
  endpoint: "https://generativelanguage.googleapis.com/v1",
};
const field = (title: string) => ({ type: "string", title, maxLength: 2000 });
const integer = (title: string, maximum: number, minimum = 1) => ({ type: "integer", title, minimum, maximum });
const sections = [
  { key: "ai.text", title: "Text generation", defaults: textDefaults, properties: {
    provider: { ...field("Provider"), enum: ["template", "gemini", "ollama", "openrouter"] },
    model: field("Model"), endpoint: field("API endpoint"),
    apiKey: field("API key (optional for local Ollama)"), batchSize: integer("Batch size", 20),
    maxConcurrentRequests: integer("Maximum concurrent requests", 10),
    timeoutSeconds: integer("Timeout (seconds)", 120, 5),
    maxOutputTokens: integer("OpenRouter maximum output tokens per batch", 32768, 128),
    reasoningEnabled: { type: "boolean", title: "OpenRouter extended reasoning (slower; leave off for short stories)" },
  }},
  { key: "ai.images", title: "Image generation", defaults: imageDefaults, properties: {
    provider: { ...field("Provider"), enum: ["gemini"] }, model: field("Image model"),
    endpoint: field("Image API endpoint"), apiKey: field("Image API key"),
  }},
  { key: "ai.credits", title: "Credits", defaults: creditDefaults, properties: {
    coursePremiumOnly: { type: "boolean", title: "Course AI · Require Premium", default: false },
    courseWordCost: { type: ["integer", "null"], minimum: 0, maximum: 10000, title: "Course AI · Credits per generated item",
      description: "0 makes course enrichment free. Leave blank to inherit the text rate. An existing meaning needs no generation in word practice." },
    associationPremiumOnly: { type: "boolean", title: "Manual AI associations · Require Premium", default: false },
    textCost: integer("Credits per generated association", 10000),
    imagePremiumOnly: { type: "boolean", title: "Metered image jobs · Require Premium", default: false },
    imageCost: integer("Credits per image", 10000),
    imagesEnabled: { type: "boolean", title: "Enable image generation" },
  }},
];

export function CreditSettings() {
  const section = sections.find(item => item.key === "ai.credits")!;
  return <SettingsForm section={section} fields={section.properties} />;
}

function SettingsForm({ section, fields }: {
  section: typeof sections[number]; fields?: Record<string, unknown>;
}) {
  const { config, isLoading, error, saveConfig, loadError, refreshConfig } = useConfigEditor({
    configKey: section.key, defaultValue: section.defaults,
  });
  if (loadError) return <Alert message={loadError} type="error" showIcon
    action={<Button onClick={() => void refreshConfig()}>Retry</Button>} />;
  const submit = (values: Record<string, unknown>) => {
    const next = fields ? { ...config, ...values } : { ...values };
    // Ant's cleared number field is null. The API inherits the text rate by omission.
    if (section.key === "ai.credits" && next.courseWordCost == null) delete next.courseWordCost;
    return saveConfig(next);
  };
  return <Space direction="vertical" style={{ width: "100%" }}>
    {error && <Alert type="error" message={error} />}
    {section.key === "ai.text" && <Alert type="info" showIcon
      message="Choose the provider, then set its model, endpoint and key."
      description="Gemini uses a base URL ending in /v1beta. Ollama uses its full /api/chat URL. OpenRouter uses https://openrouter.ai/api/v1/chat/completions, your OpenRouter API key, and an exact model ID from its catalog (provider/model). When switching provider, update all three fields. Template uses no external API. OpenRouter is supported for text generation only." />}
    {fields && <Alert type="info" showIcon message="Access and usage are independent"
      description="Premium controls access. Credits are reserved before generation and charged for successful items. Automatic room hints, built-in art and uploaded photos use no credits. Image pricing applies to metered image jobs only." />}
    <ConfigEditorForm title={fields ? "Cost per successful generation" : section.title} loading={isLoading} formData={section.key === "ai.text" ? normalizeTextSettings(config) : config} onSubmit={submit}
      uiSchema={{ apiKey: { "ui:widget": "password" }, geminiApiKey: { "ui:widget": "password" } }}
      schema={{ type: "object", additionalProperties: false, properties: fields ?? section.properties }} />
  </Space>;
}

export default function AiConfigTab() {
  return <Space direction="vertical" style={{ width: "100%" }}>
    <Alert type="info" showIcon message="AI configuration"
      description="Saved in the database. Changes apply to new requests and image jobs without restarting the API. Text and images have separate models and credentials. Template sentences are free; images require a model, API key, and the enable switch." />
    <Tabs items={sections.filter(section => section.key !== "ai.credits").map((section) => ({
      key: section.key, label: section.title, children: <SettingsForm section={section} />,
    }))} />
  </Space>;
}
