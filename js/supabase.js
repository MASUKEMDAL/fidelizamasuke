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
    let pointsEarned = 0;
    if (amount >= 10) {
      pointsEarned = Math.floor(amount / 5);
    }

    const giftAwarded = amount >= 100;

    try {
      const { data: purchaseData, error: purchaseError } = await supabase
        .from('purchases')
        .insert([{
          customer_id: customerId,
          amount,
          points_earned: pointsEarned,
          gift_awarded: giftAwarded
        }])
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      if (giftAwarded) {
        const { error: giftError } = await supabase
          .from('gifts')
          .insert([{
            purchase_id: purchaseData.id,
            customer_id: customerId,
            description: 'Brinde por compra acima de R$ 100'
          }]);

        if (giftError) console.error('Erro ao criar brinde:', giftError);
      }

      const { data: customerData, error: customerError } = await supabase.rpc('update_customer_purchase', {
        p_customer_id: customerId,
        p_points: pointsEarned,
        p_amount: amount
      });

      if (customerError) {
        const { data: fallbackData, error: fallbackError } = await supabase
          .from('customers')
          .select('*')
          .eq('id', customerId)
          .single();

        if (!fallbackError) {
          await supabase
            .from('customers')
            .update({
              points: fallbackData.points + pointsEarned,
              monthly_points: (fallbackData.monthly_points || 0) + pointsEarned,
              total_spent: parseFloat(fallbackData.total_spent || 0) + parseFloat(amount),
              last_purchase: new Date().toISOString()
            })
            .eq('id', customerId);
        }
      }

      const { data: updatedCustomer } = await supabase
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .single();

      return {
        success: true,
        data: { purchase: purchaseData, customer: updatedCustomer },
        pointsEarned,
        giftAwarded
      };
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
  },

  async getMonthlyRanking(month = null) {
    if (!month) {
      const now = new Date();
      month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    const { data, error } = await supabase
      .from('customers')
      .select('id, name, phone, monthly_points')
      .order('monthly_points', { ascending: false })
      .limit(10);

    return { data, error, month };
  },

  async getCustomerGifts(customerId) {
    const { data, error } = await supabase
      .from('gifts')
      .select(`
        *,
        purchases (
          amount,
          created_at
        )
      `)
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    return { data, error };
  },

  async getMonthlyWinner(month = null) {
    if (!month) {
      const now = new Date();
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1);
      month = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
    }

    const { data, error } = await supabase
      .from('monthly_winners')
      .select(`
        *,
        customers (
          name,
          phone
        )
      `)
      .eq('month', month)
      .order('points_total', { ascending: false })
      .limit(1)
      .maybeSingle();

    return { data, error };
  }
};