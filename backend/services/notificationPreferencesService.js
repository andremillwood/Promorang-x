const { supabase } = require('../lib/supabase');

const defaults = {
    email_low_stock: true, email_redemptions: true, email_payouts: true,
    email_budget_alerts: true, email_weekly_summary: true, digest_frequency: 'immediate'
};

const storedKeys = {email_low_stock:'low_stock',email_redemptions:'redemptions',email_payouts:'payouts', email_budget_alerts:'budget_alerts',email_weekly_summary:'weekly_summary'};
function normalize(input = {}) {
    const safe = {};
    for (const key of Object.keys(defaults)) {
        const value = input?.[storedKeys[key] || key] ?? input?.[key];
        if (key === 'digest_frequency' ? ['immediate','daily','weekly','never'].includes(value) : typeof value === 'boolean') safe[key] = value;
    }
    return safe;
}

async function getPreferences(userId) {
    const {data,error} = await supabase.from('notification_preferences').select('*')
        .eq('user_id',userId).maybeSingle();
    if (error) throw error;
    return {user_id:userId,...defaults,...normalize(data?.preferences)};
}

async function updatePreferences(userId, preferences) {
    const {data,error} = await supabase.rpc('merge_notification_options', {
        member_id:userId, options:Object.fromEntries(Object.entries(normalize(preferences)).map(([key,value])=>[storedKeys[key]||key,value]))
    });
    if (error) throw error;
    return {user_id:userId,...defaults,...normalize(data)};
}

async function createDefaultPreferences(userId) {
    return updatePreferences(userId, {});
}

/**
 * Check if user wants to receive a specific notification type
 * @param {string} userId - User ID
 * @param {string} notificationType - Type of notification
 * @returns {boolean} Whether user wants this notification
 */
async function shouldSendNotification(userId, notificationType) {
    try {
        const preferences = await getPreferences(userId);

        const preferenceMap = {
            'low_stock': preferences.email_low_stock,
            'redemption': preferences.email_redemptions,
            'payout': preferences.email_payouts,
            'budget_alert': preferences.email_budget_alerts,
            'weekly_summary': preferences.email_weekly_summary
        };

        return preferenceMap[notificationType] === true && preferences.digest_frequency !== "never";
    } catch (error) {
        console.error('Error checking notification preference:', error);
        return false;
    }
}

/**
 * Get email history for a user
 * @param {string} userId - User ID
 * @param {object} options - Query options
 * @returns {array} Email logs
 */
async function getEmailHistory(userId, options = {}) {
    const { limit = 50, offset = 0, emailType } = options;

    const {data,error} = await supabase.rpc('notification_mail_history',{
        member_id:userId,category:emailType || null,page_size:Number(limit)||50,page_offset:Number(offset)||0
    });
    if(error) throw error;
    return data || [];
}

module.exports = {
    getPreferences,
    updatePreferences,
    createDefaultPreferences,
    shouldSendNotification,
    getEmailHistory
};
