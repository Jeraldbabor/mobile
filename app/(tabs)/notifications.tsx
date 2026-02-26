import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    RefreshControl,
    TouchableOpacity,
    ActivityIndicator,
} from 'react-native';
import api from '@/lib/api';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface NotificationItem {
    id: number;
    title: string;
    body: string;
    type: string;
    read_at: string | null;
    created_at: string;
    data?: any;
}

export default function NotificationsScreen() {
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const theme = {
        bg: isDark ? '#0F172A' : '#F8FAFC',
        card: isDark ? '#1E293B' : '#FFFFFF',
        cardUnread: isDark ? '#1E3A5F' : '#EFF6FF',
        text: isDark ? '#F1F5F9' : '#1E293B',
        textSecondary: isDark ? '#94A3B8' : '#64748B',
        border: isDark ? '#334155' : '#E2E8F0',
        accent: '#3B82F6',
    };

    const fetchNotifications = useCallback(async () => {
        try {
            const response = await api.get('/mobile/notifications');
            setNotifications(response.data.notifications?.data || response.data.notifications || []);
            setUnreadCount(response.data.unread_count || 0);
        } catch (err) {
            console.error('Failed to fetch notifications', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchNotifications();
    }, [fetchNotifications]);

    const markAsRead = async (id: number) => {
        try {
            await api.patch(`/mobile/notifications/${id}/read`);
            setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
        } catch (err) {
            console.error('Failed to mark notification as read', err);
        }
    };

    const markAllAsRead = async () => {
        try {
            await api.patch('/mobile/notifications/read-all');
            setNotifications((prev) =>
                prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() }))
            );
            setUnreadCount(0);
        } catch (err) {
            console.error('Failed to mark all as read', err);
        }
    };

    const getNotificationIcon = (type: string) => {
        switch (type) {
            case 'attendance_in': return '📥';
            case 'attendance_out': return '📤';
            default: return '🔔';
        }
    };

    const formatTime = (dateStr: string) => {
        const date = new Date(dateStr);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        const diffDays = Math.floor(diffHours / 24);
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString();
    };

    const renderItem = ({ item }: { item: NotificationItem }) => {
        const isUnread = !item.read_at;

        return (
            <TouchableOpacity
                style={[
                    styles.notificationItem,
                    {
                        backgroundColor: isUnread ? theme.cardUnread : theme.card,
                        borderColor: theme.border,
                    },
                ]}
                onPress={() => isUnread && markAsRead(item.id)}
                activeOpacity={0.7}
            >
                <View style={styles.notificationIcon}>
                    <Text style={{ fontSize: 24 }}>{getNotificationIcon(item.type)}</Text>
                </View>
                <View style={styles.notificationContent}>
                    <View style={styles.notificationHeader}>
                        <Text style={[styles.notificationTitle, { color: theme.text }]} numberOfLines={1}>
                            {item.title}
                        </Text>
                        {isUnread && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={[styles.notificationBody, { color: theme.textSecondary }]} numberOfLines={2}>
                        {item.body}
                    </Text>
                    <Text style={[styles.notificationTime, { color: theme.textSecondary }]}>
                        {formatTime(item.created_at)}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <View style={[styles.centered, { backgroundColor: theme.bg }]}>
                <ActivityIndicator size="large" color={theme.accent} />
            </View>
        );
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.bg }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.card }]}>
                <Text style={[styles.headerTitle, { color: theme.text }]}>Notifications</Text>
                {unreadCount > 0 && (
                    <TouchableOpacity onPress={markAllAsRead} style={styles.markAllBtn}>
                        <Text style={[styles.markAllText, { color: theme.accent }]}>Mark all read</Text>
                    </TouchableOpacity>
                )}
            </View>

            {unreadCount > 0 && (
                <View style={[styles.unreadBanner, { backgroundColor: theme.accent + '15' }]}>
                    <Text style={{ color: theme.accent, fontWeight: '600', fontSize: 13 }}>
                        {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
                    </Text>
                </View>
            )}

            <FlatList
                data={notifications}
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />
                }
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={{ fontSize: 48, marginBottom: 12 }}>🔕</Text>
                        <Text style={[styles.emptyTitle, { color: theme.text }]}>No Notifications</Text>
                        <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                            You&apos;ll see notifications here when students scan at the gate.
                        </Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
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
    markAllBtn: { paddingVertical: 6, paddingHorizontal: 12 },
    markAllText: { fontSize: 14, fontWeight: '600' },
    unreadBanner: {
        paddingVertical: 8,
        paddingHorizontal: 20,
        marginHorizontal: 20,
        borderRadius: 10,
        marginBottom: 8,
    },
    list: { paddingHorizontal: 24, paddingBottom: 100 },
    notificationItem: {
        flexDirection: 'row',
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        marginBottom: 16,
        gap: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    notificationIcon: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    notificationContent: { flex: 1 },
    notificationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    notificationTitle: { fontSize: 15, fontWeight: '700', flex: 1, marginRight: 8 },
    unreadDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#3B82F6',
    },
    notificationBody: { fontSize: 13, marginTop: 4, lineHeight: 18 },
    notificationTime: { fontSize: 11, marginTop: 6 },
    empty: { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
    emptyTitle: { fontSize: 18, fontWeight: '700' },
    emptyText: { fontSize: 14, textAlign: 'center', marginTop: 4, paddingHorizontal: 40 },
});
