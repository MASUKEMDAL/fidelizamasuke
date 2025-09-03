import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);

// Auth helpers
export const authHelpers = {
  async signUp(email, password, name, phone) {
    try {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            phone
          }
        }
      });

      if (authError) throw authError;

      // Create customer record
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .insert([{
          id: authData.user.id,
          name,
          phone,
          email,
          password_hash: 'handled_by_supabase_auth'
        }])
        .select()
        .single();

      if (customerError) throw customerError;

      return { success: true, data: customerData };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    return { success: !error, error: error?.message };
  },

  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },

  async getCustomerData(userId) {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', userId)
      .single();

    return { data, error };
  }
};

// Database helpers
export const dbHelpers = {
  async getCustomerByPhone(phone) {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('phone', phone.replace(/\D/g, ''))
      .single();

    return { data, error };
  },

  async addPurchase(customerId, amount) {
    // Calculate points: 1 point for every R$ 5 spent (minimum R$ 10 for any points)
    let pointsEarned = 0;
    if (amount >= 10) {
      pointsEarned = Math.floor(amount / 5);
    }

    try {
      // Add purchase record
      const { data: purchaseData, error: purchaseError } = await supabase
        .from('purchases')
        .insert([{
          customer_id: customerId,
          amount,
          points_earned: pointsEarned
        }])
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // Update customer points and total spent
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .update({
          points: supabase.raw(`points + ${pointsEarned}`),
          total_spent: supabase.raw(`total_spent + ${amount}`),
          last_purchase: new Date().toISOString()
        })
        .eq('id', customerId)
        .select()
        .single();

      if (customerError) throw customerError;

      return { success: true, data: { purchase: purchaseData, customer: customerData }, pointsEarned };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  async getCustomerPurchases(customerId) {
    const { data, error } = await supabase
      .from('purchases')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    return { data, error };
  },

  async getTopCustomers(limit = 10) {
    const { data, error } = await supabase
      .from('customers')
      .select('name, phone, points, total_spent')
      .order('points', { ascending: false })
      .limit(limit);

    return { data, error };
  },

  async getRewards() {
    const { data, error } = await supabase
      .from('rewards')
      .select('*')
      .eq('active', true)
      .order('points_required', { ascending: true });

    return { data, error };
  }
};