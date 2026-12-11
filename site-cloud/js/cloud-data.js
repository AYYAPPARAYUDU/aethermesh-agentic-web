/**
 * Public cloud service catalog, regional latency profiles, and FinOps cost model
 * shared between the interactive visual stack builder, site actions, and action bridge.
 */
export class CloudData {
  static SERVICES = [
    {
      id: "edge-gateway",
      name: "Edge API Gateway & WAF",
      tier: "edge",
      monthlyUsd: 38,
      p95Ms: 8,
      compliance: ["Zero-Trust Auth", "Rate Limiting", "TLS 1.3"],
      summary: "Global DDoS protection, JWT validation, and intelligent ingress routing."
    },
    {
      id: "serverless-workers",
      name: "Edge Compute Workers",
      tier: "compute",
      monthlyUsd: 45,
      p95Ms: 14,
      compliance: ["Stateless Isolation", "Zero-Cold-Start"],
      summary: "Multi-region TypeScript/WebAssembly runtime for API & webhook orchestration."
    },
    {
      id: "llm-gpu-cluster",
      name: "Dedicated LLM Inference Node",
      tier: "ai",
      monthlyUsd: 210,
      p95Ms: 68,
      compliance: ["Private VPC", "No-Retention Inference"],
      summary: "Low-latency OpenAI-compatible inference cluster with quantized model batching."
    },
    {
      id: "qdrant-vector",
      name: "Qdrant Hybrid Vector DB",
      tier: "data",
      monthlyUsd: 64,
      p95Ms: 16,
      compliance: ["HNSW Encryption", "Tenant Namespacing"],
      summary: "High-recall semantic + sparse BM25 vector retrieval for grounded RAG."
    },
    {
      id: "managed-postgres",
      name: "Managed Postgres + pgvector",
      tier: "data",
      monthlyUsd: 58,
      p95Ms: 19,
      compliance: ["AES-256 At Rest", "Point-in-Time Recovery"],
      summary: "ACID relational core for transactional state, users, and audit logs."
    },
    {
      id: "redis-semantic-cache",
      name: "Redis Semantic Cache",
      tier: "cache",
      monthlyUsd: 29,
      p95Ms: 3,
      compliance: ["In-Memory TLS", "TTL Governance"],
      summary: "Cuts duplicate LLM & vector queries by up to 42% with sub-5ms hits."
    },
    {
      id: "kafka-event-bus",
      name: "Serverless Event Stream",
      tier: "ops",
      monthlyUsd: 52,
      p95Ms: 11,
      compliance: ["Dead-Letter Queues", "Schema Registry"],
      summary: "Durable asynchronous pub/sub backbone for decoupled agent workflows."
    },
    {
      id: "otel-observability",
      name: "OpenTelemetry Trace Mesh",
      tier: "ops",
      monthlyUsd: 34,
      p95Ms: 2,
      compliance: ["PII Redaction", "SOC2 Audit Stream"],
      summary: "Real-time distributed traces, latency histograms, and FinOps token metering."
    }
  ];

  static REGIONS = {
    "eu-central": {
      label: "eu-central (Frankfurt · GDPR Strict)",
      multiplier: 1.08,
      residency: "EU Sovereign / GDPR Ready"
    },
    "us-east": {
      label: "us-east (Virginia · Lowest Base Cost)",
      multiplier: 1.0,
      residency: "US SOC2 Availability Zone"
    },
    "ap-south": {
      label: "ap-south (Mumbai · APAC Edge)",
      multiplier: 1.04,
      residency: "India DPDP / APAC Zone"
    }
  };

  static PEER_AUDITOR_URL = "https://shieldsec-peer-auditor.vercel.app/sec_auditor";
}
