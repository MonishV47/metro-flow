export type TaskStatus =
  | 'Backlog'
  | 'Ready'
  | 'In Progress'
  | 'Review/Testing'
  | 'Done';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TaskModule = 'Task A' | 'Task B' | 'Task C' | 'Task D' | 'Task E';

export type UserRole = 'Lead Engineer' | 'Developer' | 'QA Reviewer';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface PertEstimate {
  optimistic: number;
  mostLikely: number;
  pessimistic: number;
  expectedHours: number;
}

export interface TaskItem {
  id: string;
  code: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  module: TaskModule;
  assigneeName: string;
  assigneeId?: string;
  blockerNote?: string;
  acceptanceCriteria: string[];
  pert: PertEstimate;
  updatedAt: string;
  createdAt: string;
}

export type WipLimits = Record<TaskStatus, number>;

export interface TestCaseItem {
  id: string;
  testId: string;
  requirementId: string;
  scenario: string;
  entryStation: string;
  exitStation: string;
  cardId: string;
  eventId: string;
  sameStationPolicy: boolean;
  expectedResult: string;
  expectedFare: number | null;
  expectedValid: boolean;
  actualResult: string;
  actualFare: number | null;
  status: 'Pending' | 'Pass' | 'Fail';
  lastRunAt?: string;
  lastRunBy?: string;
}

export interface FareTransaction {
  id: string;
  eventId: string;
  cardId: string;
  entryStation: string;
  exitStation: string;
  stationSpan: number;
  fareAmount: number;
  status: 'Charged' | 'Rejected' | 'Duplicate Ignored';
  reason: string;
  createdAt: string;
  operatorName: string;
}

export interface EvidenceItem {
  id: string;
  label: string;
  category: 'Artifacts' | 'CI/CD & Docker' | 'Testing & QA' | 'Submission';
  completed: boolean;
  notes: string;
  updatedAt: string;
}

export interface PresenceMember {
  id: string;
  name: string;
  role: UserRole;
}

export interface MetroStation {
  code: string;
  name: string;
  zone: number;
  line: 'North-South Line' | 'East-West Line' | 'Airport Express';
  index: number;
}

export const TASK_STATUSES: TaskStatus[] = [
  'Backlog',
  'Ready',
  'In Progress',
  'Review/Testing',
  'Done',
];

export const DEFAULT_WIP_LIMITS: WipLimits = {
  Backlog: 12,
  Ready: 5,
  'In Progress': 3,
  'Review/Testing': 3,
  Done: 99,
};

const STATION_NAMES: string[] = [
  'Central Terminal', 'Civic Plaza', 'Market Square', 'Museum North', 'Tech Park Gate',
  'Harbor Front', 'University Ave', 'botanical Gardens', 'Old Town', 'Library Junction',
  'Union Station', 'Commerce Center', 'Riverbank', 'Sports Complex', 'Arts District',
  'Eastgate', 'Industrial Way', 'Medical Center', 'Observatory Hill', 'Lakeside',
  'Westfield', 'Transit Hub West', 'Cedar Park', 'Foundry Row', 'Glassworks',
  'Metro Depot', 'Oakridge', 'Fairgrounds', 'Highland', 'South Junction',
  'Pinecrest', 'Greenway', 'Silver Creek', 'Summit View', 'Valley Forge',
  'Bridgewater', 'Seaport', 'Lighthouse Point', 'Bayshore', 'Terminal Two',
  'Northgate', 'Maple Grove', 'Ridgewood', 'Crescent Park', 'Brookside',
  'Hillcrest', 'Parkview', 'Ironworks', 'Canal Street', 'Station Fifty',
  'Innovation Hub', 'Science Center', 'Solar Park', 'Heritage Square', 'Crown Heights',
  'Skyline Plaza', 'Cargo Terminal', 'Logistics Park', 'Airport South', 'Airport North',
];

export const METRO_STATIONS: MetroStation[] = STATION_NAMES.map((rawName, idx) => {
  const num = idx + 1;
  const code = `S${String(num).padStart(2, '0')}`;
  const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);
  const zone = Math.ceil(num / 15);
  const line: MetroStation['line'] =
    num <= 20 ? 'North-South Line' : num <= 40 ? 'East-West Line' : 'Airport Express';
  return { code, name, zone, line, index: num };
});
