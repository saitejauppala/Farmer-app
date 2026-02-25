export type Role = 'Developer' | 'Strategist' | 'Analyzer' | 'Presenter' | 'Admin';

export interface AuthUser {
  id: string;
  userUid: string;
  name: string;
  email: string;
  role: Role;
  teamId: string | null;
  teamUid?: string | null;
  createdAt?: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: AuthUser;
  mustCollaborate?: boolean;
}

export interface TeamSummary {
  _id: string;
  teamUid: string;
  name: string;
  projectTitle: string | null;
  startDate: string | null;
  targetDate: string | null;
  isProjectAssigned?: boolean;
}

export interface TeamOverviewItem {
  teamId: string;
  teamUid: string;
  name: string;
  projectTitle: string | null;
  teamScore: number;
  riskStatus: 'At Risk' | 'On Track';
  actualVelocity: number;
  requiredVelocity: number;
  estimatedCompletionDate: string | null;
}

export interface TeamsOverview {
  totals: {
    totalTeams: number;
    averageTeamScore: number;
    atRiskTeams: number;
    onTrackTeams: number;
    unassignedTeams?: number;
  };
  teams: TeamOverviewItem[];
}

export interface CollaborationUserLite {
  id: string;
  name: string;
  email: string;
  role: Role;
  userUid: string;
}

export interface CollaborationInviteItem {
  id: string;
  createdAt: string;
  inviter?: CollaborationUserLite | null;
  invitee?: CollaborationUserLite | null;
  team?: {
    id: string;
    teamUid: string;
    name: string;
  } | null;
}

export interface CollaborationTeamMember {
  role: Exclude<Role, 'Admin'>;
  id: string;
  userUid: string;
  name: string;
  email: string;
}

export interface CollaborationContext {
  me: {
    id: string;
    name: string;
    email: string;
    role: Role;
    userUid: string;
    teamId: string | null;
  };
  team: {
    id: string;
    teamUid: string;
    name: string;
    projectTitle: string | null;
    isProjectAssigned: boolean;
    members: CollaborationTeamMember[];
  } | null;
  incomingInvites: CollaborationInviteItem[];
  outgoingInvites: CollaborationInviteItem[];
}

export interface RoleComparisonItem {
  role: Role;
  averageProgress: number;
  velocity: number;
  contributionPercentage: number;
  consistencyScore: number;
}

export interface BurnDownPoint {
  date: string;
  idealRemaining: number;
  actualRemaining: number;
}

export interface ContributionSlice {
  name: string;
  value: number;
  hours: number;
}

export interface WeeklyProductivityPoint {
  week: string;
  DeveloperHours: number;
  StrategistHours: number;
  AnalyzerHours: number;
  PresenterHours: number;
  DeveloperProgress: number;
  StrategistProgress: number;
  AnalyzerProgress: number;
  PresenterProgress: number;
}

export interface LeaderboardItem {
  userId: string;
  name: string;
  role: Role;
  averageProgress: number;
  consistencyScore: number;
  contributionPercentage: number;
  score: number;
  rank: number;
}

export interface TeamAnalytics {
  team: {
    id: string;
    teamUid: string;
    name: string;
    projectTitle: string | null;
    startDate: string;
    targetDate: string;
    roleWeights: {
      Developer: number;
      Strategist: number;
      Analyzer: number;
      Presenter: number;
    };
  };
  teamScore: number;
  risk: {
    status: 'At Risk' | 'On Track';
    actualVelocity: number;
    requiredVelocity: number;
  };
  estimatedCompletionDate: string | null;
  estimatedRoleCompletion: Record<string, string | null>;
  roleComparison: RoleComparisonItem[];
  weeklyProductivity: WeeklyProductivityPoint[];
  contributionPie: ContributionSlice[];
  burnDown: BurnDownPoint[];
  roleRanking: (RoleComparisonItem & { rank: number })[];
  leaderboard: LeaderboardItem[];
  notifications: string[];
}

export interface WeeklyTrendPoint {
  week: string;
  averageProgress: number;
  totalHours: number;
  entries: number;
}

export interface UserAnalytics {
  user: AuthUser;
  averageProgress: number;
  velocity: number;
  stdDeviation: number;
  consistencyScore: number;
  contributionPercentage: number;
  weeklyTrend: WeeklyTrendPoint[];
  recentEntries: {
    date: string;
    percentage: number;
    hoursSpent: number;
  }[];
  rank: number | null;
  score: number | null;
}
