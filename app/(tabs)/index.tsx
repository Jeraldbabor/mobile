import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '@/context/auth';
import api from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface DashboardData {
  role: string;
  // Parent
  students?: any[];
  total_students?: number;
  // Teacher
  assignments?: any[];
  students_today?: any[];
  // Principal
  present_today?: number;
  absent_today?: number;
  attendance_rate?: number;
  // Student
  student?: any;
  recent_scans?: any[];
}

export default function HomeScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening');
  }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      const response = await api.get('/mobile/dashboard');
      setData(response.data);
    } catch (err) {
      console.error('Failed to fetch dashboard', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboard();
  }, [fetchDashboard]);

  const theme = {
    bg: isDark ? '#0F172A' : '#F8FAFC',
    card: isDark ? '#1E293B' : '#FFFFFF',
    text: isDark ? '#F1F5F9' : '#1E293B',
    textSecondary: isDark ? '#94A3B8' : '#64748B',
    border: isDark ? '#334155' : '#E2E8F0',
    accent: '#3B82F6',
    green: '#10B981',
    red: '#EF4444',
    orange: '#F59E0B',
  };

  const StatCard = ({ title, value, color, emoji }: { title: string; value: string | number; color: string; emoji: string }) => (
    <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border, shadowColor: color }]}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
        <Text style={styles.statEmoji}>{emoji}</Text>
      </View>
      <View style={styles.statInfo}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={[styles.statTitle, { color: theme.textSecondary }]}>{title}</Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={theme.accent} />
      </View>
    );
  }

  const getRoleBadgeColor = () => {
    switch (user?.role) {
      case 'parent': return '#3B82F6';
      case 'teacher': return '#10B981';
      case 'principal': return '#F59E0B';
      case 'student': return '#8B5CF6';
      default: return '#6B7280';
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.card }]}>
        <View style={styles.headerContent}>
          <View>
            <Text style={[styles.greeting, { color: theme.textSecondary }]}>
              Good {greeting},
            </Text>
            <Text style={[styles.userName, { color: theme.text }]}>{user?.name} 👋</Text>
          </View>
          <View style={[styles.roleBadge, { backgroundColor: getRoleBadgeColor() + '20' }]}>
            <Text style={[styles.roleText, { color: getRoleBadgeColor() }]}>
              {user?.role?.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        {/* Parent Dashboard */}
        {user?.role === 'parent' && data && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Your Children</Text>
            {data.students?.map((student: any) => (
              <View key={student.id} style={[styles.studentCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.studentHeader}>
                  <View>
                    <Text style={[styles.studentName, { color: theme.text }]}>
                      {student.first_name} {student.last_name}
                    </Text>
                    <Text style={[styles.studentGrade, { color: theme.textSecondary }]}>
                      Grade {student.grade} — Section {student.section}
                    </Text>
                  </View>
                  {student.attendance_logs?.length > 0 ? (
                    <View style={[styles.statusBadge, { backgroundColor: '#10B98120' }]}>
                      <Text style={{ color: '#10B981', fontWeight: '700', fontSize: 12 }}>
                        ✅ {student.attendance_logs[0].direction === 'in' ? 'At School' : 'Left School'}
                      </Text>
                    </View>
                  ) : (
                    <View style={[styles.statusBadge, { backgroundColor: '#EF444420' }]}>
                      <Text style={{ color: '#EF4444', fontWeight: '700', fontSize: 12 }}>Not Scanned</Text>
                    </View>
                  )}
                </View>
                {student.attendance_logs?.length > 0 && (
                  <View style={[styles.scanInfo, { borderTopColor: theme.border }]}>
                    <Text style={[styles.scanText, { color: theme.textSecondary }]}>
                      Last scan: {new Date(student.attendance_logs[0].scanned_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                )}
              </View>
            ))}
            {(!data.students || data.students.length === 0) && (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No children linked to your account yet.</Text>
            )}
          </>
        )}

        {/* Teacher Dashboard */}
        {user?.role === 'teacher' && data && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Your Sections</Text>
            {data.students_today?.map((section: any, index: number) => (
              <View key={index} style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionName, { color: theme.text }]}>
                    Grade {section.grade} — {section.section}
                  </Text>
                  <Text style={[styles.sectionCount, { color: theme.accent }]}>
                    {section.present}/{section.total} present
                  </Text>
                </View>
                {/* Progress bar */}
                <View style={[styles.progressBar, { backgroundColor: theme.border }]}>
                  <View style={[styles.progressFill, { width: `${section.total > 0 ? (section.present / section.total) * 100 : 0}%`, backgroundColor: theme.green }]} />
                </View>
              </View>
            ))}
          </>
        )}

        {/* Principal Dashboard */}
        {user?.role === 'principal' && data && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>School Overview — Today</Text>
            <View style={styles.statsGrid}>
              <StatCard title="Total Students" value={data.total_students ?? 0} color={theme.accent} emoji="👨‍🎓" />
              <StatCard title="Present" value={data.present_today ?? 0} color={theme.green} emoji="✅" />
              <StatCard title="Absent" value={data.absent_today ?? 0} color={theme.red} emoji="❌" />
              <StatCard title="Rate" value={`${data.attendance_rate ?? 0}%`} color={theme.orange} emoji="📊" />
            </View>
          </>
        )}

        {/* Student Dashboard */}
        {user?.role === 'student' && data && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>My Attendance</Text>
            {data.student ? (
              <>
                <View style={[styles.studentCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Text style={[styles.studentName, { color: theme.text }]}>
                    {data.student.first_name} {data.student.last_name}
                  </Text>
                  <Text style={[styles.studentGrade, { color: theme.textSecondary }]}>
                    Grade {data.student.grade} — Section {data.student.section}
                  </Text>
                </View>
                <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 16 }]}>Recent Scans</Text>
                {data.recent_scans?.map((scan: any) => (
                  <View key={scan.id} style={[styles.scanItem, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={[styles.directionDot, { backgroundColor: scan.direction === 'in' ? theme.green : theme.orange }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.scanDirection, { color: theme.text }]}>
                        {scan.direction === 'in' ? '📥 Checked In' : '📤 Checked Out'}
                      </Text>
                      <Text style={[styles.scanTime, { color: theme.textSecondary }]}>
                        {new Date(scan.scanned_at).toLocaleString()}
                      </Text>
                    </View>
                  </View>
                ))}
              </>
            ) : (
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>No student record linked to your account.</Text>
            )}
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {},
  greeting: { fontSize: 15, marginBottom: 4 },
  userName: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  roleBadge: { alignSelf: 'flex-start', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, marginTop: 8 },
  roleText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  content: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    flex: 1,
    minWidth: '45%',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    flexDirection: 'column',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  statEmoji: { fontSize: 24 },
  statInfo: { gap: 4 },
  statValue: { fontSize: 28, fontWeight: '800', letterSpacing: -1 },
  statTitle: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  studentCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 16,
  },
  studentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  studentName: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  studentGrade: { fontSize: 14, fontWeight: '500' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  scanInfo: { borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
  scanText: { fontSize: 13 },
  sectionCard: {
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  sectionName: { fontSize: 20, fontWeight: '700' },
  sectionCount: { fontSize: 15, fontWeight: '600' },
  progressBar: { height: 8, borderRadius: 4 },
  progressFill: { height: 8, borderRadius: 4 },
  scanItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    gap: 16,
  },
  directionDot: { width: 10, height: 10, borderRadius: 5 },
  scanDirection: { fontSize: 15, fontWeight: '600' },
  scanTime: { fontSize: 12, marginTop: 2 },
  emptyText: { textAlign: 'center', fontSize: 14, marginTop: 20 },
});
