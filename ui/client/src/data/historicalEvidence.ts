export type HistoricalIncident = {
  id: string;
  service: string;
  severity: 'CRITICAL' | 'HIGH';
  timestamp: string;
  sourceRepo: string;
  sourcePath: string;
  status: string;
  mutation: string;
  telemetry: string[];
  metrics: Record<string, string | number>;
  debate: {
    consensusScore: number;
    threshold: number;
    confidence: number;
    rootCause: string;
    triage: string;
    stabilization: string;
    reasoning: string;
    agents: Array<{name: string; logic: string; triage: string; stabilization: string; rca: string}>;
    pipelineSeconds: number;
  };
  rl?: { advisory: string; confidence: number | null; mode: string };
  shadow?: {
    logicalTarget: string;
    physicalTarget: string;
    attestation: string;
    execution: string;
    verification: string;
    finalOutcome: string;
  };
  businessImpact?: {
    currency: string;
    burnRatePerMinute: number;
    manualLoss: number;
    projectedAutomatedLoss: number;
    projectedSavings: number;
    confidence: number;
    confidenceLevel: string;
    estimateKind: string;
  };
  lineage?: {
    correlationId: string;
    rootEventId: string | null;
    parentEventId: string | null;
    resultEventId: string | null;
    jetstreamSequence: number | null;
  };
};

export const historicalIncidents: HistoricalIncident[] = [
  {
    id: 'order-service_51',
    service: 'order-service',
    severity: 'HIGH',
    timestamp: '2026-09-05T03:35:50.866126+00:00',
    sourceRepo: 'sk101-art/tcp_aum + Laptop2 reports',
    sourcePath: 'runtime/final_reports + reports/verify_*/cases/order-service_51/phase34_report.json',
    status: 'RESULT_PUBLISHED',
    mutation: 'PostgreSQL capacity/remediation scenario validated against shadow-postgres-db.',
    telemetry: [
      'Root cause candidates: Database connection pool starvation; Upstream network latency',
      'Phase 2 diagnosis confidence: 0.92',
      'Laptop 2 processed the matching incident.ready parent and published a Phase34 result.'
    ],
    metrics: { diagnosis_confidence: 0.92, lifecycle_latency_seconds: 45.736 },
    debate: {
      consensusScore: 0.94,
      threshold: 0.65,
      confidence: 94,
      rootCause: 'PostgreSQL max_connections remediation selected after multi-agent review.',
      triage: 'Apply postgres.setting.update for max_connections in the shadow target.',
      stabilization: 'Verify shadow target health and recovered metrics before any further authorization.',
      reasoning: 'Laptop2 Phase3 contract records consensus and guardrail pass for the selected reversible action.',
      agents: [
        { name: 'PostgresDBA', logic: 'Database capacity settings are the most direct corrective lever.', triage: 'Validate current connection pressure and proposed max_connections value.', stabilization: 'Monitor DB health and connection saturation.', rca: 'Database connection pressure requires a bounded, reversible capacity change.' },
        { name: 'KubernetesEngineer', logic: 'Keep remediation isolated from production while validating dependent service behavior.', triage: 'Confirm logical and physical target mapping.', stabilization: 'Observe application health against the shadow database.', rca: 'Service symptoms should recover only after the database bottleneck is relieved.' },
        { name: 'SecurityAuditor', logic: 'Require policy, attestation, signature and reversibility before mutation.', triage: 'Validate guardrails and target attestation.', stabilization: 'Ensure verification evidence exists and rollback remains available.', rca: 'Safety gates must remain authoritative regardless of RL recommendation.' }
      ],
      pipelineSeconds: 45.736
    },
    rl: { advisory: 'RESTART_POD', confidence: 0.92, mode: 'SHADOW' },
    shadow: {
      logicalTarget: 'postgres-db',
      physicalTarget: 'shadow-postgres-db',
      attestation: 'ATTESTED / STRICT_MUTATE_REVERSIBLE',
      execution: 'SUCCESS',
      verification: 'VERIFIED / health_check PASSED / metrics_recovered true',
      finalOutcome: 'SANDBOX_VERIFIED'
    },
    businessImpact: {
      currency: 'USD',
      burnRatePerMinute: 6005.008333,
      manualLoss: 48040.07,
      projectedAutomatedLoss: 18015.02,
      projectedSavings: 30025.05,
      confidence: 0.95,
      confidenceLevel: 'HIGH',
      estimateKind: 'PROJECTED'
    },
    lineage: {
      correlationId: 'corr_a6a999da28b947eba1f6d4965da553a7',
      rootEventId: 'evt_0c810b4a819f422a8fd68220834c4d67',
      parentEventId: 'evt_6ee30397781546d78f011b678eda7974',
      resultEventId: 'evt_6616560aa6594f81b2edfafb0814cd8b',
      jetstreamSequence: 8251
    }
  },
  {
    id: 'test_case_1_ebpf_packet_drop', service: 'auth-gateway', severity: 'CRITICAL', timestamp: '2026-08-09T16:49:18.773151',
    sourceRepo: 'sk101-art/debate', sourcePath: 'output/test_case_1_ebpf_packet_drop.json', status: 'HISTORICAL_CAPTURE',
    mutation: 'Cilium eBPF TC program loaded restrictive CIDR block rule #841 and dropped TCP SYN packets on port 8443.',
    telemetry: ['cilium-ebpf: bpf_prog_tc_drop rule #841 action DROP proto=TCP dport=8443', '22,000 TCP SYN packets dropped by eBPF map #142', 'auth_gateway_tcp_connect_timeouts=100.0'],
    metrics: { ebpf_dropped_packets_total: 22000, auth_gateway_tcp_connect_timeouts: 100 },
    debate: { consensusScore: 1, threshold: 0.65, confidence: 85, rootCause: 'CIDR Mismatch in eBPF Map #142', triage: 'Restart cilium-agent service, update Cilium eBPF map with correct CIDR block and restart agent; monitor metrics.', stabilization: 'Monitor packet drops and connection timeouts post-restart; analyze updated logs and metrics.', reasoning: 'CIDR mismatch is the root cause of SYN packet drops, verified by all agents.', pipelineSeconds: 15.45,
      agents: [
        {name:'Optimist',logic:'Identify and correct misconfigured eBPF TC rule for auth-gateway',triage:'Review logs, identify affected CIDR block in Cilium map, update policy to match.',stabilization:'Update map, restart cilium-agent, monitor metrics.',rca:'Restrictive rule dropped all SYN packets.'},
        {name:'Critic',logic:'Verify eBPF TC configuration matches security policy CIDR block.',triage:'Review and update rule #841 safely.',stabilization:'Restart cilium-agent and monitor packet drops.',rca:'CIDR mismatch must be prevented with safer security-policy review.'},
        {name:'Fact Checker',logic:'Validate CIDR mismatch in map #142 against kernel telemetry.',triage:'Check Cilium logs for dropped packet evidence.',stabilization:'Confirm metrics recover after correction.',rca:'CIDR mismatch in eBPF map #142 caused TCP SYN drops.'}
      ] }
  },
  {
    id: 'test_case_2_etcd_raft_flapping', service: 'k8s-apiserver', severity: 'CRITICAL', timestamp: '2026-08-09T16:49:37.238331', sourceRepo: 'sk101-art/debate', sourcePath: 'output/test_case_2_etcd_raft_flapping.json', status: 'HISTORICAL_CAPTURE',
    mutation: 'Prometheus backup job saturated NVMe I/O; etcd WAL fsync rose from 2ms to 480ms and triggered Raft leader flapping.',
    telemetry: ['etcdserver: WAL fsync took 480ms', 'k8s-apiserver HTTP 503: etcdserver leader changed', 'etcd_server_has_leader=0'], metrics: { etcd_disk_wal_fsync_duration_seconds: 0.48, apiserver_request_total_503: 480 },
    debate: { consensusScore: 1, threshold: 0.65, confidence: 85, rootCause: 'NVMe disk I/O saturation causing high WAL fsync latency', triage: 'Review Prometheus backup job, verify NVMe usage, limit I/O if needed, restart affected control-plane services.', stabilization: 'Track WAL fsync latency and monitor for further Raft instability.', reasoning: 'Disk saturation explains the WAL latency and leader-flapping evidence.', pipelineSeconds: 8.75,
      agents: [
        {name:'Optimist',logic:'Investigate backup-job impact on etcd.',triage:'Review Prometheus backup configuration and contention.',stabilization:'Monitor etcd I/O after remediation.',rca:'Backup job saturated NVMe and raised WAL fsync latency.'},
        {name:'Critic',logic:'Check NVMe health and IOPS limits before restart.',triage:'Limit I/O safely to prevent further congestion.',stabilization:'Restart only if necessary and observe quorum.',rca:'Storage contention destabilized etcd quorum.'},
        {name:'Fact Checker',logic:'Validate NVMe saturation against WAL fsync telemetry.',triage:'Check backup logs and disk metrics.',stabilization:'Trend etcd WAL fsync duration.',rca:'High disk IOPS caused leader flapping.'}
      ] }
  },
  {
    id: 'test_case_3_distributed_deadlock', service: 'inventory-service', severity: 'CRITICAL', timestamp: '2026-08-09T16:49:49.000619', sourceRepo: 'sk101-art/debate', sourcePath: 'output/test_case_3_distributed_deadlock.json', status: 'HISTORICAL_CAPTURE',
    mutation: 'Inventory locks Item then Order while warehouse locks Order then Item during a concurrent two-phase saga.', telemetry: ['LockAcquisitionException deadlock between inventory_item_99 and warehouse_order_404', 'Both sides timed out after 60000ms', 'blocked_db_connections=100'], metrics: { active_deadlocks_total: 890, blocked_db_connections: 100 },
    debate: { consensusScore: 1, threshold: 0.65, confidence: 85, rootCause: 'Inconsistent locking order between inventory-service and warehouse-service leading to deadlock', triage: 'Review transaction logs and normalize lock acquisition order; add bounded timeouts.', stabilization: 'Use retry/backoff and monitor deadlock metrics.', reasoning: 'All agents identified the circular lock dependency.', pipelineSeconds: 8.16,
      agents: [
        {name:'Optimist',logic:'Break deadlock by normalizing locking order.',triage:'Align lock sequence across both services.',stabilization:'Add timeouts and monitor.',rca:'Inconsistent locking order created circular wait.'},
        {name:'Critic',logic:'Protect data integrity while recovering blocked transactions.',triage:'Rollback safely and observe locks.',stabilization:'Retry with backoff.',rca:'Distributed lock order must be deterministic.'},
        {name:'Fact Checker',logic:'Confirm circular dependency from transaction logs.',triage:'Verify locking order and timeouts.',stabilization:'Inspect DB deadlock evidence.',rca:'Two-phase commit order caused the deadlock.'}
      ] }
  },
  {
    id: 'test_case_4_tsdb_out_of_order', service: 'metrics-collector', severity: 'HIGH', timestamp: '2026-08-09T16:50:00.177786', sourceRepo: 'sk101-art/debate', sourcePath: 'output/test_case_4_tsdb_out_of_order.json', status: 'HISTORICAL_CAPTURE',
    mutation: 'Worker-node clock stepped backward 45 seconds, producing timestamps older than Prometheus TSDB head time.', telemetry: ['append failed: out of order sample', 'Rejected metric samples were 45s behind the latest ingested timestamp', 'tsdb_rejected_samples_total=14000'], metrics: { tsdb_rejected_samples_total: 14000, ntp_worker_clock_drift_seconds: -45 },
    debate: { consensusScore: 1, threshold: 0.65, confidence: 85, rootCause: 'NTP configuration issues causing time discrepancies between nodes and the TSDB', triage: 'Verify NTP settings, correct drift and restart affected services if needed.', stabilization: 'Restart metrics-collector and monitor for stable sample ingestion.', reasoning: 'Telemetry directly shows a -45s clock delta preceding out-of-order sample rejection.', pipelineSeconds: 7.81,
      agents: [
        {name:'Optimist',logic:'Synchronize node time with TSDB.',triage:'Identify affected nodes and fix NTP.',stabilization:'Restart collector and verify ingestion.',rca:'Clock lag caused out-of-order timestamps.'},
        {name:'Critic',logic:'Correct NTP without causing another disruptive clock step.',triage:'Review time-sync configuration and drift policy.',stabilization:'Monitor collector stability.',rca:'NTP misconfiguration caused backward clock jumps.'},
        {name:'Fact Checker',logic:'Validate -45s drift against TSDB rejection logs.',triage:'Inspect NTP logs.',stabilization:'Confirm synchronized timestamps.',rca:'Backward clock adjustment caused stale sample timestamps.'}
      ] }
  },
  {
    id: 'test_case_5_istio_ejection_loop', service: 'payment-processor', severity: 'CRITICAL', timestamp: '2026-08-09T16:50:11.008027', sourceRepo: 'sk101-art/debate', sourcePath: 'output/test_case_5_istio_ejection_loop.json', status: 'HISTORICAL_CAPTURE',
    mutation: 'DestinationRule configured consecutiveGatewayErrors=1, maxEjectionPercent=100 and baseEjectionTime=600s, ejecting all pods after one startup-lag error.', telemetry: ['envoy outlier ejection_event consecutive_gateway_failure', '3/3 payment-processor pods ejected', 'istio ingress: no healthy upstream'], metrics: { envoy_outlier_detection_ejections_total: 3, istio_no_healthy_upstream_rate_percent: 100 },
    debate: { consensusScore: 1, threshold: 0.65, confidence: 85, rootCause: 'DestinationRule misconfiguration leading to simultaneous pod ejections', triage: 'Reduce maxEjectionPercent, use a safer baseEjectionTime and redeploy payment-processor pods.', stabilization: 'Monitor Envoy outlier ejection and no-healthy-upstream metrics.', reasoning: 'All agents tied the outage to over-aggressive outlier detection settings.', pipelineSeconds: 9.88,
      agents: [
        {name:'Optimist',logic:'Adjust DestinationRule to prevent simultaneous pod ejection.',triage:'Review Envoy logs and recent Istio changes.',stabilization:'Use safer ejection percentage/time and redeploy.',rca:'Over-aggressive outlier settings ejected all pods.'},
        {name:'Critic',logic:'Use conservative ejection settings and preserve rollback.',triage:'Validate DestinationRule configuration before change.',stabilization:'Observe mesh health after rollout.',rca:'100% ejection policy amplified one transient 504.'},
        {name:'Fact Checker',logic:'Correlate ejection events with DestinationRule values.',triage:'Check Envoy ejection metrics.',stabilization:'Verify healthy upstream returns.',rca:'Single-error threshold plus 100% ejection caused total service removal.'}
      ] }
  }
];

export const historicalAuditEvents = historicalIncidents.flatMap((incident) => [
  { incidentId: incident.id, at: incident.timestamp, type: 'REPORT_CAPTURED', source: `${incident.sourceRepo}:${incident.sourcePath}`, detail: 'Historical repository evidence loaded into static demo.' },
  { incidentId: incident.id, at: incident.timestamp, type: 'DEBATE_DECISION', source: incident.sourceRepo, detail: `${incident.debate.rootCause} (${incident.debate.confidence}% confidence)` },
]);
