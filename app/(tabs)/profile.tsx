import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ScrollView,
    Platform,
} from 'react-native';
import { useAuth } from '@/context/auth';
import { useColorScheme } from '@/hooks/use-color-scheme';

export default function ProfileScreen() {
    const { user, logout } = useAuth();
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';

    const theme = {
        bg: isDark ? '#0F172A' : '#F8FAFC',
        card: isDark ? '#1E293B' : '#FFFFFF',
        text: isDark ? '#F1F5F9' : '#1E293B',
        textSecondary: isDark ? '#94A3B8' : '#64748B',
        border: isDark ? '#334155' : '#E2E8F0',
        accent: '#3B82F6',
        red: '#EF4444',
    };

    const handleLogout = () => {
        if (Platform.OS === 'web') {
            // Web browser popups can be blocked or cause async thread issues. Let's logout instantly.
            logout();
        } else {
            Alert.alert('Logout', 'Are you sure you want to sign out?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: logout },
            ]);
        }
    };

    const getRoleBadge = () => {
        const colors: Record<string, { bg: string; text: string }> = {
            parent: { bg: '#3B82F620', text: '#3B82F6' },
            teacher: { bg: '#10B98120', text: '#10B981' },
            principal: { bg: '#F59E0B20', text: '#F59E0B' },
            student: { bg: '#8B5CF620', text: '#8B5CF6' },
        };
        const c = colors[user?.role || ''] || { bg: '#6B728020', text: '#6B7280' };
        return c;
    };

    const badge = getRoleBadge();

    const InfoRow = ({ label, value }: { label: string; value: string }) => (
        <View style={[styles.infoRow, { borderBottomColor: theme.border }]}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>{label}</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>{value}</Text>
        </View>
    );

    return (
        <ScrollView style={[styles.container, { backgroundColor: theme.bg }]}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.card }]}>
                <View style={[styles.avatar, { backgroundColor: theme.accent + '20' }]}>
                    <Text style={[styles.avatarText, { color: theme.accent }]}>
                        {user?.name?.charAt(0).toUpperCase() || '?'}
                    </Text>
                </View>
                <Text style={[styles.name, { color: theme.text }]}>{user?.name}</Text>
                <Text style={[styles.email, { color: theme.textSecondary }]}>{user?.email}</Text>
                <View style={[styles.roleBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[styles.roleText, { color: badge.text }]}>
                        {user?.role?.charAt(0).toUpperCase()}{user?.role?.slice(1)}
                    </Text>
                </View>
            </View>

            {/* Info Card */}
            <View style={styles.content}>
                <View style={[styles.infoCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>Account Information</Text>
                    <InfoRow label="Full Name" value={user?.name || '—'} />
                    <InfoRow label="Email" value={user?.email || '—'} />
                    <InfoRow label="Role" value={user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : '—'} />
                    <InfoRow label="School" value={user?.school?.name || '—'} />
                </View>

                {/* About */}
                <View style={[styles.infoCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>About</Text>
                    <InfoRow label="App" value="CampusEye GateSystem" />
                    <InfoRow label="Version" value="1.0.0" />
                </View>

                {/* Logout Button */}
                <TouchableOpacity
                    style={[styles.logoutButton, { backgroundColor: theme.red + '15', borderColor: theme.red + '30' }]}
                    onPress={handleLogout}
                    activeOpacity={0.7}
                >
                    <Text style={[styles.logoutText, { color: theme.red }]}>Sign Out</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        alignItems: 'center',
        paddingTop: 70,
        paddingBottom: 32,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 5,
        marginBottom: 8,
    },
    avatar: {
        width: 72,
        height: 72,
        borderRadius: 36,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    avatarText: { fontSize: 28, fontWeight: '800' },
    name: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
    email: { fontSize: 14, marginTop: 4 },
    roleBadge: {
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 4,
        marginTop: 10,
    },
    roleText: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
    content: { padding: 24, paddingBottom: 120 },
    infoCard: {
        borderRadius: 24,
        borderWidth: 1,
        padding: 24,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    cardTitle: { fontSize: 18, fontWeight: '800', marginBottom: 12 },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
    },
    infoLabel: { fontSize: 14 },
    infoValue: { fontSize: 15, fontWeight: '600' },
    logoutButton: {
        borderRadius: 20,
        paddingVertical: 18,
        alignItems: 'center',
        borderWidth: 1,
        marginTop: 12,
    },
    logoutText: { fontSize: 18, fontWeight: '800' },
});
