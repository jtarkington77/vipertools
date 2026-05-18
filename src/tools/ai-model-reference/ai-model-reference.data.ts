// Static AI model reference. Figures are approximate and change frequently —
// always verify with the provider's official documentation.
export interface AIModel {
  name: string
  provider: string
  context: number // tokens
  maxOutput: number // tokens
  cutoff: string
  strengths: string
  useCases: string
  api: string
  pricing: 'free' | 'paid' | 'enterprise'
  multimodal: boolean
  code: number // 1-5
  reasoning: number // 1-5
}

export const MODELS: AIModel[] = [
  { name: 'Claude 3.5 Sonnet', provider: 'Anthropic', context: 200000, maxOutput: 8192, cutoff: 'Apr 2024', strengths: 'Balanced quality/speed, agentic, coding', useCases: 'Coding, agents, analysis', api: 'API + Bedrock + Vertex', pricing: 'paid', multimodal: true, code: 5, reasoning: 5 },
  { name: 'Claude 3 Opus', provider: 'Anthropic', context: 200000, maxOutput: 4096, cutoff: 'Aug 2023', strengths: 'Deep reasoning, nuance', useCases: 'Complex analysis, research', api: 'API + Bedrock + Vertex', pricing: 'paid', multimodal: true, code: 4, reasoning: 5 },
  { name: 'Claude 3.5 Haiku', provider: 'Anthropic', context: 200000, maxOutput: 8192, cutoff: 'Jul 2024', strengths: 'Fast, cheap, capable', useCases: 'High-volume, low-latency', api: 'API + Bedrock + Vertex', pricing: 'paid', multimodal: false, code: 4, reasoning: 4 },
  { name: 'Claude 3 Haiku', provider: 'Anthropic', context: 200000, maxOutput: 4096, cutoff: 'Aug 2023', strengths: 'Cheapest, very fast', useCases: 'Classification, extraction', api: 'API + Bedrock + Vertex', pricing: 'paid', multimodal: true, code: 3, reasoning: 3 },
  { name: 'GPT-4o', provider: 'OpenAI', context: 128000, maxOutput: 16384, cutoff: 'Oct 2023', strengths: 'Multimodal, fast, realtime', useCases: 'General, voice, vision', api: 'API + Azure', pricing: 'paid', multimodal: true, code: 5, reasoning: 4 },
  { name: 'GPT-4o mini', provider: 'OpenAI', context: 128000, maxOutput: 16384, cutoff: 'Oct 2023', strengths: 'Cheap, capable', useCases: 'High-volume tasks', api: 'API + Azure', pricing: 'paid', multimodal: true, code: 4, reasoning: 3 },
  { name: 'GPT-4 Turbo', provider: 'OpenAI', context: 128000, maxOutput: 4096, cutoff: 'Dec 2023', strengths: 'Strong general model', useCases: 'General, coding', api: 'API + Azure', pricing: 'paid', multimodal: true, code: 4, reasoning: 4 },
  { name: 'GPT-3.5 Turbo', provider: 'OpenAI', context: 16385, maxOutput: 4096, cutoff: 'Sep 2021', strengths: 'Cheap, fast legacy', useCases: 'Simple chat, drafts', api: 'API + Azure', pricing: 'paid', multimodal: false, code: 3, reasoning: 2 },
  { name: 'o1', provider: 'OpenAI', context: 200000, maxOutput: 100000, cutoff: 'Oct 2023', strengths: 'Deep chain-of-thought reasoning', useCases: 'Math, science, hard problems', api: 'API', pricing: 'paid', multimodal: true, code: 5, reasoning: 5 },
  { name: 'o1-mini', provider: 'OpenAI', context: 128000, maxOutput: 65536, cutoff: 'Oct 2023', strengths: 'Cheaper reasoning', useCases: 'STEM, coding reasoning', api: 'API', pricing: 'paid', multimodal: false, code: 5, reasoning: 5 },
  { name: 'o3-mini', provider: 'OpenAI', context: 200000, maxOutput: 100000, cutoff: 'Oct 2023', strengths: 'Fast reasoning, cost-efficient', useCases: 'Coding, STEM', api: 'API', pricing: 'paid', multimodal: false, code: 5, reasoning: 5 },
  { name: 'Gemini 1.5 Pro', provider: 'Google', context: 2000000, maxOutput: 8192, cutoff: 'Nov 2023', strengths: 'Huge context, multimodal', useCases: 'Long docs, video, audio', api: 'AI Studio + Vertex', pricing: 'paid', multimodal: true, code: 4, reasoning: 4 },
  { name: 'Gemini 1.5 Flash', provider: 'Google', context: 1000000, maxOutput: 8192, cutoff: 'Nov 2023', strengths: 'Fast, long context, cheap', useCases: 'High-volume long-context', api: 'AI Studio + Vertex', pricing: 'free', multimodal: true, code: 3, reasoning: 3 },
  { name: 'Gemini 2.0 Flash', provider: 'Google', context: 1000000, maxOutput: 8192, cutoff: 'Aug 2024', strengths: 'Agentic, fast, multimodal', useCases: 'Agents, realtime, tools', api: 'AI Studio + Vertex', pricing: 'free', multimodal: true, code: 4, reasoning: 4 },
  { name: 'Llama 3.1 405B', provider: 'Meta', context: 128000, maxOutput: 4096, cutoff: 'Dec 2023', strengths: 'Top open-weight model', useCases: 'Self-host, fine-tune', api: 'Open weights', pricing: 'free', multimodal: false, code: 4, reasoning: 4 },
  { name: 'Llama 3.1 70B', provider: 'Meta', context: 128000, maxOutput: 4096, cutoff: 'Dec 2023', strengths: 'Strong open model', useCases: 'Self-host general', api: 'Open weights', pricing: 'free', multimodal: false, code: 4, reasoning: 4 },
  { name: 'Llama 3.1 8B', provider: 'Meta', context: 128000, maxOutput: 4096, cutoff: 'Dec 2023', strengths: 'Small, runs locally', useCases: 'Edge, on-device', api: 'Open weights', pricing: 'free', multimodal: false, code: 3, reasoning: 3 },
  { name: 'Llama 3.2 Vision', provider: 'Meta', context: 128000, maxOutput: 4096, cutoff: 'Dec 2023', strengths: 'Open multimodal', useCases: 'Vision + text self-host', api: 'Open weights', pricing: 'free', multimodal: true, code: 3, reasoning: 3 },
  { name: 'Mistral Large', provider: 'Mistral', context: 128000, maxOutput: 4096, cutoff: '2024', strengths: 'Strong EU model, multilingual', useCases: 'General, coding', api: 'API + Azure', pricing: 'paid', multimodal: false, code: 4, reasoning: 4 },
  { name: 'Mistral Small', provider: 'Mistral', context: 32000, maxOutput: 4096, cutoff: '2024', strengths: 'Efficient', useCases: 'Cheap general', api: 'API', pricing: 'paid', multimodal: false, code: 3, reasoning: 3 },
  { name: 'Mixtral 8x7B', provider: 'Mistral', context: 32000, maxOutput: 4096, cutoff: '2023', strengths: 'MoE, open weights', useCases: 'Self-host general', api: 'Open weights', pricing: 'free', multimodal: false, code: 3, reasoning: 3 },
  { name: 'Mixtral 8x22B', provider: 'Mistral', context: 64000, maxOutput: 4096, cutoff: '2024', strengths: 'Large MoE open model', useCases: 'Self-host high quality', api: 'Open weights', pricing: 'free', multimodal: false, code: 4, reasoning: 4 },
  { name: 'Qwen 2.5 72B', provider: 'Alibaba', context: 128000, maxOutput: 8192, cutoff: '2024', strengths: 'Strong multilingual + code', useCases: 'Self-host, coding', api: 'Open weights', pricing: 'free', multimodal: false, code: 5, reasoning: 4 },
  { name: 'DeepSeek R1', provider: 'DeepSeek', context: 128000, maxOutput: 32768, cutoff: '2024', strengths: 'Open reasoning model', useCases: 'Math, reasoning, STEM', api: 'API + Open weights', pricing: 'free', multimodal: false, code: 5, reasoning: 5 },
  { name: 'DeepSeek V3', provider: 'DeepSeek', context: 128000, maxOutput: 8192, cutoff: '2024', strengths: 'Strong cheap MoE', useCases: 'General, coding', api: 'API + Open weights', pricing: 'paid', multimodal: false, code: 5, reasoning: 4 },
  { name: 'Phi-4', provider: 'Microsoft', context: 16000, maxOutput: 4096, cutoff: '2024', strengths: 'Tiny, strong reasoning', useCases: 'Edge, on-device reasoning', api: 'Open weights', pricing: 'free', multimodal: false, code: 4, reasoning: 4 },
  { name: 'Gemma 2 27B', provider: 'Google', context: 8192, maxOutput: 4096, cutoff: '2024', strengths: 'Open, efficient', useCases: 'Self-host general', api: 'Open weights', pricing: 'free', multimodal: false, code: 3, reasoning: 3 },
  { name: 'Command R+', provider: 'Cohere', context: 128000, maxOutput: 4096, cutoff: '2024', strengths: 'RAG & tool use', useCases: 'Enterprise RAG, agents', api: 'API', pricing: 'enterprise', multimodal: false, code: 3, reasoning: 4 },
  { name: 'Command R', provider: 'Cohere', context: 128000, maxOutput: 4096, cutoff: '2024', strengths: 'Cheaper RAG model', useCases: 'RAG, retrieval', api: 'API', pricing: 'enterprise', multimodal: false, code: 3, reasoning: 3 },
  { name: 'Perplexity Sonar', provider: 'Perplexity', context: 127000, maxOutput: 4096, cutoff: 'Live web', strengths: 'Web-grounded answers', useCases: 'Search, citations', api: 'API', pricing: 'paid', multimodal: false, code: 3, reasoning: 3 },
  { name: 'Grok 2', provider: 'xAI', context: 128000, maxOutput: 4096, cutoff: '2024', strengths: 'X-integrated, current events', useCases: 'General, realtime social', api: 'API', pricing: 'paid', multimodal: true, code: 3, reasoning: 3 },
  { name: 'Grok 3', provider: 'xAI', context: 128000, maxOutput: 8192, cutoff: '2024', strengths: 'Stronger reasoning, agentic', useCases: 'General, reasoning', api: 'API', pricing: 'paid', multimodal: true, code: 4, reasoning: 4 },
];
