import { Linking } from 'react-native';
import Toast from 'react-native-toast-message';

/** One place for the support contacts shown across the app. */
export const SUPPORT = {
  whatsapp: 'https://wa.me/message/5Y7ISQFRXKLBJ1',
  phone: '063-9272097',
  email: 'rieraagromart@gmail.com',
  hours: '8am to 6pm',
};

const open = (url, problem) => Linking.openURL(url).catch(() => {
  Toast.show({ type: 'error', text1: problem, text2: `You can also email ${SUPPORT.email}.` });
});

/** The RieRa website (riera-web, on Railway), where the terms and policies live. */
export const WEBSITE = 'https://riera.gospelar.com';

export const openWebsite = (path = '') => Linking.openURL(`${WEBSITE}${path}`).catch(() => {
  Toast.show({ type: 'error', text1: "We couldn't open the page", text2: `Visit ${WEBSITE.replace('https://', '')}${path} in your browser.` });
});

export const openWhatsApp = () => open(SUPPORT.whatsapp, "We couldn't open WhatsApp");
export const callSupport = () => open(`tel:${SUPPORT.phone}`, "We couldn't start the call");
export const emailSupport = (subject, body = '') => Linking.openURL(
  `mailto:${SUPPORT.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
).catch(() => Toast.show({ type: 'error', text1: 'No email app found', text2: `Write to ${SUPPORT.email}.` }));
