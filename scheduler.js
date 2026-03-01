/**
 * CPU Scheduling Algorithms
 * Implements: FCFS, SJF (Non-Preemptive), Priority (Non-Preemptive), Round Robin
 */

// ─── Process Color Palette ─────────────────────────────────────────────────
const PROCESS_COLORS = [
  '#4F46E5','#0EA5E9','#10B981','#F59E0B','#EF4444',
  '#8B5CF6','#EC4899','#06B6D4','#84CC16','#F97316',
  '#6366F1','#14B8A6','#EAB308','#F43F5E','#3B82F6',
];

function getColor(index) {
  return PROCESS_COLORS[index % PROCESS_COLORS.length];
}

// ─── First Come First Serve (FCFS) ────────────────────────────────────────
function runFCFS(processes) {
  // Sort by arrival time (stable sort)
  const procs = [...processes].sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));

  let currentTime = 0;
  const gantt = [];
  const results = [];

  for (const proc of procs) {
    if (currentTime < proc.arrival) {
      gantt.push({ pid: 'Idle', start: currentTime, end: proc.arrival, color: null });
      currentTime = proc.arrival;
    }
    const start = currentTime;
    const end   = currentTime + proc.burst;
    gantt.push({ pid: proc.id, start, end, color: proc.color });
    const turnaround = end - proc.arrival;
    const waiting    = turnaround - proc.burst;
    results.push({ ...proc, start, end, waiting, turnaround });
    currentTime = end;
  }

  return { gantt, results };
}

// ─── Shortest Job First (SJF) — Non-Preemptive ────────────────────────────
function runSJF(processes) {
  const procs = processes.map(p => ({ ...p, done: false }));
  let currentTime = 0;
  const gantt  = [];
  const results = [];
  let completed = 0;

  while (completed < procs.length) {
    // Gather available (arrived & not done)
    const available = procs.filter(p => !p.done && p.arrival <= currentTime);

    if (available.length === 0) {
      // CPU idle
      const nextArrival = Math.min(...procs.filter(p => !p.done).map(p => p.arrival));
      gantt.push({ pid: 'Idle', start: currentTime, end: nextArrival, color: null });
      currentTime = nextArrival;
      continue;
    }

    // Pick shortest burst; tie-break by arrival, then id
    available.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival || a.id.localeCompare(b.id));
    const proc = available[0];

    const start = currentTime;
    const end   = currentTime + proc.burst;
    gantt.push({ pid: proc.id, start, end, color: proc.color });
    const turnaround = end - proc.arrival;
    const waiting    = turnaround - proc.burst;
    results.push({ ...proc, start, end, waiting, turnaround });

    proc.done   = true;
    currentTime = end;
    completed++;
  }

  return { gantt, results };
}

// ─── Priority Scheduling — Non-Preemptive (lower number = higher priority) ─
function runPriority(processes) {
  const procs = processes.map(p => ({ ...p, done: false }));
  let currentTime = 0;
  const gantt  = [];
  const results = [];
  let completed = 0;

  while (completed < procs.length) {
    const available = procs.filter(p => !p.done && p.arrival <= currentTime);

    if (available.length === 0) {
      const nextArrival = Math.min(...procs.filter(p => !p.done).map(p => p.arrival));
      gantt.push({ pid: 'Idle', start: currentTime, end: nextArrival, color: null });
      currentTime = nextArrival;
      continue;
    }

    // Lower priority number = higher priority; tie by arrival, then id
    available.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival || a.id.localeCompare(b.id));
    const proc = available[0];

    const start = currentTime;
    const end   = currentTime + proc.burst;
    gantt.push({ pid: proc.id, start, end, color: proc.color });
    const turnaround = end - proc.arrival;
    const waiting    = turnaround - proc.burst;
    results.push({ ...proc, start, end, waiting, turnaround });

    proc.done   = true;
    currentTime = end;
    completed++;
  }

  return { gantt, results };
}

// ─── Round Robin ──────────────────────────────────────────────────────────
function runRoundRobin(processes, quantum) {
  const procs = processes.map(p => ({ ...p, remaining: p.burst, firstRun: -1 }))
    .sort((a, b) => a.arrival - b.arrival);

  const gantt   = [];
  const results = [];
  const queue   = [];        // ready queue (indices)
  let currentTime = 0;
  let completed   = 0;
  let i = 0;                 // next process to potentially enqueue

  // Add processes arriving at time 0
  while (i < procs.length && procs[i].arrival <= currentTime) {
    queue.push(i++);
  }

  while (completed < procs.length) {
    if (queue.length === 0) {
      // Idle gap
      if (i < procs.length) {
        const nextArrival = procs[i].arrival;
        gantt.push({ pid: 'Idle', start: currentTime, end: nextArrival, color: null });
        currentTime = nextArrival;
        while (i < procs.length && procs[i].arrival <= currentTime) queue.push(i++);
      }
      continue;
    }

    const idx  = queue.shift();
    const proc = procs[idx];

    const execTime = Math.min(quantum, proc.remaining);
    const start    = currentTime;
    const end      = currentTime + execTime;

    gantt.push({ pid: proc.id, start, end, color: proc.color });
    currentTime = end;
    proc.remaining -= execTime;

    // Enqueue newly arrived processes
    while (i < procs.length && procs[i].arrival <= currentTime) queue.push(i++);

    if (proc.remaining > 0) {
      queue.push(idx);   // re-queue
    } else {
      const turnaround = end - proc.arrival;
      const waiting    = turnaround - proc.burst;
      results.push({ ...proc, start: -1, end, waiting, turnaround });
      completed++;
    }
  }

  // Sort results by process id for display
  results.sort((a, b) => a.id.localeCompare(b.id));
  return { gantt, results };
}

// ─── Compute Averages ─────────────────────────────────────────────────────
function computeAverages(results) {
  if (!results.length) return { avgWaiting: 0, avgTurnaround: 0 };
  const avgWaiting    = results.reduce((s, r) => s + r.waiting,    0) / results.length;
  const avgTurnaround = results.reduce((s, r) => s + r.turnaround, 0) / results.length;
  return { avgWaiting: +avgWaiting.toFixed(2), avgTurnaround: +avgTurnaround.toFixed(2) };
}

// ─── Main dispatcher ─────────────────────────────────────────────────────
function runAlgorithm(algorithm, processes, quantum = 2) {
  if (!processes || processes.length === 0) return null;
  switch (algorithm) {
    case 'fcfs':     return runFCFS(processes);
    case 'sjf':      return runSJF(processes);
    case 'priority': return runPriority(processes);
    case 'rr':       return runRoundRobin(processes, quantum);
    default:         return null;
  }
}
