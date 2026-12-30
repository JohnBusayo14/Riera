import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import { Lock, Mail, Phone, Trash2, User, WifiOff } from 'lucide-react-native';
import { useAuth } from '../auth/AuthContext';
import apiClient from '../services/apiClient';
import { moneyShort, pick } from '../utils/format';
import {
  Avatar, Button, EmptyState, Field, Notice, Pill, Row, RowGroup, Screen, Section, Sheet, SkeletonList, Text, space,
} from '../components/ui';
import { openWhatsApp } from './support';

const ROLE_LABEL = { SELLER: 'Seller', DRIVER: 'Driver', BUYER: 'Buyer', ADMIN: 'Admin' };
const PASSWORD_HINT = 'At least 8 characters, with a capital letter, a small letter, a number and a symbol.';
const EMPTY_PASSWORDS = { current: '', new: '', confirm: '' };

function PasswordSheet({ visible, onClose }) {
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (key) => (text) => {
    setValues((prev) => ({ ...prev, [key]: text }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };
  const close = () => {
    setValues(EMPTY_PASSWORDS);
    setErrors({});
    onClose();
  };

  const handlePasswordUpdate = async () => {
    const found = {};
    if (!values.current) found.current = 'Enter the password you use now.';
    if (!values.new) found.new = 'Enter a new password.';
    if (!values.confirm) found.confirm = 'Enter the new password again.';
    else if (values.new !== values.confirm) found.confirm = 'The two new passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await apiClient.post('/auth/change-password', {
        oldPassword: values.current,
        newPassword: values.new,
        confirmNewPassword: values.confirm,
      });
      close();
      Toast.show({ type: 'success', text1: 'Password changed' });
    } catch (error) {
      const data = error.response?.data;
      if (Array.isArray(data?.errors)) setErrors({ new: data.errors });
      else if (error.response?.status === 400) setErrors({ current: 'This is not your current password.' });
      else setErrors({ form: "We couldn't change your password. Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title="Change password"
      footer={<Button title="Change password" loading={saving} onPress={handlePasswordUpdate} />}
    >
      {errors.form ? <Notice tone="danger" style={{ marginBottom: space.lg }}>{errors.form}</Notice> : null}
      <Field label="Current password" password autoCapitalize="none" autoComplete="current-password" value={values.current} error={errors.current} onChangeText={set('current')} />
      <Field label="New password" password autoCapitalize="none" autoComplete="new-password" hint={PASSWORD_HINT} value={values.new} error={errors.new} onChangeText={set('new')} />
      <Field label="New password again" password autoCapitalize="none" autoComplete="new-password" value={values.confirm} error={errors.confirm} onChangeText={set('confirm')} />
    </Sheet>
  );
}

/** Asks for the password, then deletes. The server says what has to be finished first. */
function DeleteAccountSheet({ visible, onClose, onDeleted, isBuyer }) {
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState('');
  const [problem, setProblem] = useState(null); // null | { title, body, help }
  const [deleting, setDeleting] = useState(false);

  const close = () => {
    setPassword('');
    setWrong('');
    setProblem(null);
    onClose();
  };

  const handleDelete = async () => {
    if (!password) { setWrong('Enter your password.'); return; }
    setWrong('');
    setProblem(null);
    setDeleting(true);
    try {
      await apiClient.post('/auth/delete-account', { password });
    } catch (error) {
      const message = error.response?.data?.message;
      setDeleting(false);
      if (error.response?.status === 400) setWrong(message || 'That password is not right.');
      else if (error.response?.status === 409) setProblem({ title: 'Something to finish first', body: message });
      else setProblem({ title: "We couldn't delete it", body: 'Your account is still active. Try again, or ask our support team to delete it for you.', help: true });
      return;
    }
    onDeleted();
  };

  return (
    <Sheet
      visible={visible}
      onClose={close}
      dismissable={!deleting}
      title="Delete your account?"
      footer={<Button title="Delete my account" variant="danger" icon={Trash2} loading={deleting} onPress={handleDelete} />}
    >
      {problem ? (
        <Notice
          tone="danger"
          title={problem.title}
          action={problem.help ? 'Message support on WhatsApp' : undefined}
          onAction={openWhatsApp}
          style={{ marginBottom: space.lg }}
        >
          {problem.body}
        </Notice>
      ) : null}
      <Text color="inkSoft" style={{ marginBottom: space.lg }}>
        {isBuyer
          ? `This cannot be undone. Your details are removed. Spend the money in your wallet first, or message our support team to get it refunded: anything under ${moneyShort(1000)} will be lost.`
          : `This cannot be undone. Your details, ID photos and bank accounts are removed. Withdraw your money first: anything under ${moneyShort(1000)} is too small to withdraw and will be lost.`}
      </Text>
      <Field
        label="Your password"
        password
        autoCapitalize="none"
        autoComplete="current-password"
        value={password}
        error={wrong}
        onChangeText={(text) => { setPassword(text); setWrong(''); }}
      />
    </Sheet>
  );
}

export default function AccountSettingsScreen() {
  const { currentUser, token, login, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [errors, setErrors] = useState({});

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get('/auth/profile');
      const loaded = { name: pick(data, 'name') || '', email: pick(data, 'email') || '', phone: pick(data, 'phone') || '', role: pick(data, 'role') };
      setUser(loaded);
      setForm({ name: loaded.name, email: loaded.email, phone: loaded.phone });
    } catch (error) {
      console.log('Profile load failed:', error?.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const set = (key) => (text) => {
    setForm((prev) => ({ ...prev, [key]: text }));
    setErrors((prev) => ({ ...prev, [key]: undefined, form: undefined }));
  };

  const cancelEdit = () => {
    setForm({ name: user.name, email: user.email, phone: user.phone });
    setErrors({});
    setEditing(false);
  };

  const emailChanged = !!user && form.email.trim().toLowerCase() !== user.email.toLowerCase();

  const handleUpdate = async () => {
    const found = {};
    if (!form.name.trim()) found.name = 'Enter your name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = 'Enter a full email address, like name@example.com.';
    if (form.phone.replace(/\D/g, '').length < 9) found.phone = 'Enter your full phone number.';
    setErrors(found);
    if (Object.keys(found).length) return;

    // Only send what changed. The server un-verifies the account whenever it is
    // given an email, even when the address is the same.
    const changes = {};
    if (form.name.trim() !== user.name) changes.name = form.name.trim();
    if (emailChanged) changes.email = form.email.trim().toLowerCase();
    if (form.phone.trim() !== user.phone) changes.phone = form.phone.trim();
    if (!Object.keys(changes).length) { setEditing(false); return; }

    setSaving(true);
    try {
      await apiClient.put('/auth/profile', changes);
      const next = { ...user, ...changes };
      setUser(next);
      setForm({ name: next.name, email: next.email, phone: next.phone });
      setEditing(false);
      login({ ...currentUser, ...changes }, token); // Keeps the name in the menu and home page in step.
      Toast.show({
        type: 'success',
        text1: 'Details saved',
        text2: changes.email ? 'Open the link we emailed you to confirm the new address.' : undefined,
      });
    } catch (error) {
      setErrors({ form: pick(error.response?.data, 'message') || "We couldn't save your details. Check your connection and try again." });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleted = () => {
    setDeletingAccount(false);
    Toast.show({ type: 'success', text1: 'Your account was deleted' });
    logout();
  };

  if (loading || !user) {
    return (
      <Screen title="Your details">
        {loading ? <SkeletonList count={3} height={130} /> : (
          <EmptyState icon={WifiOff} title="We couldn't load your details" body="Check your connection and try again." action="Try again" onAction={fetchProfile} />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      title="Your details"
      footer={editing ? (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button title="Cancel" variant="soft" disabled={saving} onPress={cancelEdit} />
          <Button title="Save" grow loading={saving} onPress={handleUpdate} />
        </View>
      ) : null}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg, paddingVertical: space.sm }}>
        <Avatar name={user.name} size={68} />
        <View style={{ flex: 1, gap: space.xs }}>
          <Text variant="title" numberOfLines={2}>{user.name || 'Your account'}</Text>
          <Pill label={ROLE_LABEL[(user.role || '').toUpperCase()] || 'Member'} tone="success" />
        </View>
      </View>

      <Section title="Contact details" action={editing ? undefined : 'Edit'} onAction={() => setEditing(true)} style={{ marginTop: space.xl }}>
        {editing ? (
          <>
            {errors.form ? <Notice tone="danger" style={{ marginBottom: space.lg }}>{errors.form}</Notice> : null}
            <Field label="Full name" icon={User} autoComplete="name" value={form.name} error={errors.name} onChangeText={set('name')} />
            <Field
              label="Email address"
              icon={Mail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={form.email}
              error={errors.email}
              hint={emailChanged ? 'We will email you a link. Your account is not verified until you open it.' : undefined}
              onChangeText={set('email')}
            />
            <Field label="Phone number" icon={Phone} keyboardType="phone-pad" autoComplete="tel" value={form.phone} error={errors.phone} onChangeText={set('phone')} />
          </>
        ) : (
          <RowGroup>
            <Row icon={User} title={user.name || 'Not added'} subtitle="Full name" />
            <Row icon={Mail} title={user.email || 'Not added'} subtitle="Email address" />
            <Row icon={Phone} title={user.phone || 'Not added'} subtitle="Phone number" />
          </RowGroup>
        )}
      </Section>

      {editing ? null : (
        <Section title="Security">
          <RowGroup>
            <Row icon={Lock} title="Change password" onPress={() => setChangingPassword(true)} />
            <Row icon={Trash2} danger title="Delete account" subtitle="Removes your account and data for good" onPress={() => setDeletingAccount(true)} />
          </RowGroup>
        </Section>
      )}

      <PasswordSheet visible={changingPassword} onClose={() => setChangingPassword(false)} />
      <DeleteAccountSheet visible={deletingAccount} onClose={() => setDeletingAccount(false)} onDeleted={handleDeleted} isBuyer={(user.role || '').toUpperCase() === 'BUYER'} />
    </Screen>
  );
}
