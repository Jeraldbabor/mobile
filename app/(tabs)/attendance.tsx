import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    RefreshControl,
    ActivityIndicator,
} from 'react-native';
import api from '@/lib/api';
import { useAuth } from '@/context/auth';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface AttendanceLogItem {
    id: number;
    rfid_code: string;
    direction: 'in' | 'out';
    scanned_at: string;
    student?: {
        id: number;
        first_name: string;
        last_name: string;
        grade: string;
        section: string;
    };
}

export default function AttendanceScreen() {
    const { user } = useAuth();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const theme = {
        bg: isDark ? '#0F172A' : '#F8FAFC',
        card: isDark ? '#1E293B' : '#FFFFFF',
        text: isDark ? '#F1F5F9' : '#1E293B',
        textSecondary: isDark ? '#94A3B8' : '#64748B',
        border: isDark ? '#334155' : '#E2E8F0',
        accent: '#3B82F6',
        green: '#10B981',
        orange: '#F59E0B',
    };

    const fetchData = useCallback(async () => {
        try {
            const response = await api.get('/mobile/dashboard');
            setData(response.data);
        } catch (err) {
            console.error('Failed to fetch attendance data', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData();
    }, [fetchData]);

    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const formatDate = (dateStr: string) => {
        return new Date(dateStr).toLocaleDateString([], { month: 'short', day: 'numeric' });
    };

    if (loading) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.bg }]}>
                <ActivityIndicator size="large" color={theme.accent} />
            </View>
        );
    }

    // Teacher view — show students by section
    if (user?.role === 'teacher' && data?.students_today) {
        return (
            <View style={[styles.container, { backgroundColor: theme.bg }]}>
                <View style={[styles.header, { backgroundColor: theme.card }]}>
                    <Text style={[styles.headerTitle, { color: theme.text }]}>Attendance</Text>
                    <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>Today&apos;s student scans</Text>
                </View>

                <FlatList
                    data={data.students_today}
                    keyExtractor={(_, index) => index.toString()}
                    contentContainerStyle={styles.list}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
                    renderItem={({ item: section }) => (
                        <View style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                            <View style={styles.sectionHeader}>
                                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                                    Grade {section.grade} — {section.section}
                                </Text>
                                <Text style={[styles.sectionCount, { color: theme.accent }]}>
                                    {section.present}/{section.total}
                                </Text>
                            </View>

                            {section.students.map((student: any) => {
                                const lastScan = student.attendance_logs?.[0];
                                return (
                                    <View key={student.id} style={[styles.studentRow, { borderTopColor: theme.border }]}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.studentName, { color: theme.text }]}>
                                                {student.first_name} {student.last_name}
                                            </Text>
                                        </View>
                                        {lastScan ? (
                                            <View style={[styles.scanBadge, { backgroundColor: lastScan.direction === 'in' ? theme.green + '20' : theme.orange + '20' }]}>
                                                <Text style={{ color: lastScan.direction === 'in' ? theme.green : theme.orange, fontSize: 12, fontWeight: '700' }}>
                                                    {lastScan.direction === 'in' ? '📥 IN' : '📤 OUT'} {formatTime(lastScan.scanned_at)}
                                                </Text>
                                            </View>
                                        ) : (
                                            <Text style={[styles.absentText, { color: theme.textSecondary }]}>—</Text>
                                        )}
                                    </View>
                                );
                            })}
                        </View>
                    )}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Text style={{ fontSize: 48, marginBottom: 12 }}>📋</Text>
                            <Text style={[styles.emptyTitle, { color: theme.text }]}>No Sections Assigned</Text>
                            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                                Contact admin to assign you to grade sections.
                            </Text>
                        </View>
                    }
                />
            </View>
        );
    }

    // Principal view — show all logs for today
    if (user?.role === 'principal') {
        return (
            <View style={[styles.container, { backgroundColor: theme.bg }]}>
                <View style={[styles.header, { backgroundColor: theme.card }]}>
                    <Text style={[styles.headerTitle, { color: theme.text }]}>Attendance</Text>
                    <Text style={[styles.headerSubtitle, { color: theme.textSecondary }]}>School-wide overview</Text>
                </View>

                <View style={styles.list}>
                    <View style={[styles.statsRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        <View style={styles.statItem}>
                            <Text style={[styles.statBigValue, { color: theme.green }]}>{data?.present_today ?? 0}</Text>
                            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Present</Text>
                        </View>
                        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                        <View style={styles.statItem}>
                            <Text style={[styles.statBigValue, { color: '#EF4444' }]}>{data?.absent_today ?? 0}</Text>
                            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Absent</Text>
                        </View>
                        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />
                        <View style={styles.statItem}>
                            <Text style={[styles.statBigValue, { color: theme.accent }]}>{data?.attendance_rate ?? 0}%</Text>
                            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Rate</Text>
                        </View>
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View style={[styles.centered, { backgroundColor: theme.bg }]}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>Attendance details not available for your role.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        paddingTop: 60,
        paddingBottom: 24,
        paddingHorizontal: 24,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 5,
        marginBottom: 16,
    },
    headerTitle: { fontSize: 32, fontWeight: '900', letterSpacing: -1 },
    headerSubtitle: { fontSize: 15, marginTop: 4 },
    list: { paddingHorizontal: 24, paddingBottom: 100 },
    sectionCard: {
        borderRadius: 24,
        borderWidth: 1,
        marginBottom: 20,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
    },
    sectionTitle: { fontSize: 18, fontWeight: '800' },
    sectionCount: { fontSize: 15, fontWeight: '700' },
    studentRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
    },
    studentName: { fontSize: 16, fontWeight: '600' },
    scanBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    absentText: { fontSize: 15, fontWeight: '600' },
    statsRow: {
        flexDirection: 'row',
        borderRadius: 24,
        borderWidth: 1,
        padding: 24,
        marginTop: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    statItem: { flex: 1, alignItems: 'center' },
    statDivider: { width: 1, height: '100%', marginHorizontal: 8 },
    statBigValue: { fontSize: 36, fontWeight: '900', letterSpacing: -1 },
    statLabel: { fontSize: 14, marginTop: 6, fontWeight: '500', textTransform: 'uppercase' },
    empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
    emptyTitle: { fontSize: 18, fontWeight: '700' },
    emptyText: { fontSize: 14, textAlign: 'center', marginTop: 4, paddingHorizontal: 40 },
});
