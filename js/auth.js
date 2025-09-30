import { authHelpers, dbHelpers, supabase } from './supabase.js';

class AuthManager {
  constructor() {
    this.currentUser = null;
    this.init();
  }

  async init() {
    // Check if user is already logged in
    const user = await authHelpers.getCurrentUser();
    if (user) {
      this.currentUser = user;
      await this.showDashboard();
    } else {
      this.showAuthForms();
    }

    // Listen for auth changes
    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session) {
        this.currentUser = session.user;
        await this.showDashboard();
      } else if (event === 'SIGNED_OUT') {
        this.currentUser = null;
        this.showAuthForms();
      }
    });
  }

  showAuthForms() {
    document.body.innerHTML = `
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-header">
            <img src="assets/Logo.jpg" alt="Masuke Drinks" class="auth-logo" />
            <h1>Masuke Drinks</h1>
            <p>Sistema de Fidelidade</p>
          </div>

          <div class="auth-tabs">
            <button class="auth-tab active" data-tab="login">Entrar</button>
            <button class="auth-tab" data-tab="register">Cadastrar</button>
          </div>

          <!-- Login Form -->
          <form id="loginForm" class="auth-form active">
            <div class="form-group">
              <label for="loginEmail">E-mail</label>
              <input type="email" id="loginEmail" placeholder="seu@email.com" required />
            </div>
            
            <div class="form-group">
              <label for="loginPassword">Senha</label>
              <input type="password" id="loginPassword" placeholder="Sua senha" required />
            </div>
            
            <button type="submit" class="btn btn-primary full-width">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M21 12H9"></path>
              </svg>
              Entrar
            </button>
          </form>

          <!-- Register Form -->
          <form id="registerForm" class="auth-form">
            <div class="form-group">
              <label for="registerName">Nome Completo</label>
              <input type="text" id="registerName" placeholder="Seu nome completo" required />
            </div>
            
            <div class="form-group">
              <label for="registerPhone">Telefone</label>
              <input type="tel" id="registerPhone" placeholder="(11) 99999-9999" required />
            </div>
            
            <div class="form-group">
              <label for="registerEmail">E-mail</label>
              <input type="email" id="registerEmail" placeholder="seu@email.com" required />
            </div>
            
            <div class="form-group">
              <label for="registerPassword">Senha</label>
              <input type="password" id="registerPassword" placeholder="Mínimo 6 caracteres" required minlength="6" />
            </div>
            
            <button type="submit" class="btn btn-primary full-width">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0"></path>
              </svg>
              Criar Conta
            </button>
          </form>

          <div class="auth-footer">
            <p>Ao se cadastrar, você concorda com nossos termos de uso e política de privacidade.</p>
          </div>
        </div>
      </div>
    `;

    this.bindAuthEvents();
  }

  async showDashboard() {
    const { data: customerData } = await authHelpers.getCustomerData(this.currentUser.id);
    
    if (!customerData) {
      await authHelpers.signOut();
      return;
    }

    document.body.innerHTML = `
      <header class="header">
        <div class="header-content">
          <div class="logo-section">
            <img src="assets/Logo.jpg" alt="Masuke Drinks" class="logo" />
            <div class="brand-info">
              <h1 class="brand-name">Masuke Drinks</h1>
              <p class="brand-subtitle">Sistema de Fidelidade</p>
            </div>
          </div>
          <div class="user-section">
            <span class="user-name">Olá, ${customerData.name.split(' ')[0]}!</span>
            <button id="logoutBtn" class="btn btn-ghost">
              <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path>
              </svg>
              Sair
            </button>
          </div>
        </div>
      </header>

      <main class="main-content">
        <div class="container">
          <!-- Banner Informativo -->
          <div class="promo-banner">
            <div class="promo-content">
              <div class="promo-icon">🎁</div>
              <div class="promo-text">
                <h3>Promoções Especiais!</h3>
                <p><strong>Compras acima de R$ 100</strong> ganham brinde automático! 🎉</p>
                <p><strong>Ranking Mensal:</strong> Cliente com mais pontos no mês ganha 1 caixa de cerveja! 🍺</p>
              </div>
            </div>
          </div>

          <!-- Painel do Cliente -->
          <section class="customer-dashboard">
            <div class="dashboard-header">
              <h2>Meus Pontos</h2>
              <div class="points-display-large">
                <span class="points-number">${customerData.points}</span>
                <span class="points-label">pontos totais</span>
              </div>
            </div>

            <div class="dashboard-stats">
              <div class="stat-card">
                <div class="stat-icon">🏆</div>
                <div class="stat-info">
                  <span class="stat-value">${customerData.monthly_points || 0}</span>
                  <span class="stat-label">Pontos do Mês</span>
                </div>
              </div>

              <div class="stat-card">
                <div class="stat-icon">💰</div>
                <div class="stat-info">
                  <span class="stat-value">R$ ${parseFloat(customerData.total_spent || 0).toFixed(2)}</span>
                  <span class="stat-label">Total Gasto</span>
                </div>
              </div>

              <div class="stat-card">
                <div class="stat-icon">📅</div>
                <div class="stat-info">
                  <span class="stat-value">${customerData.last_purchase ? new Date(customerData.last_purchase).toLocaleDateString('pt-BR') : 'Nunca'}</span>
                  <span class="stat-label">Última Compra</span>
                </div>
              </div>
            </div>

            <div id="nextRewardInfo" class="next-reward"></div>
          </section>

          <!-- Ranking Mensal -->
          <section class="monthly-ranking-section">
            <h2>🏆 Ranking Mensal</h2>
            <p class="ranking-subtitle">O cliente com mais pontos no mês ganha 1 caixa de cerveja!</p>
            <div id="monthlyRanking" class="ranking-list"></div>
          </section>

          <!-- Meus Brindes -->
          <section class="gifts-section">
            <h2>🎁 Meus Brindes</h2>
            <div id="giftsList" class="gifts-list"></div>
          </section>

          <!-- Histórico de Compras -->
          <section class="purchase-history">
            <h2>Histórico de Compras</h2>
            <div id="purchasesList" class="purchases-list"></div>
          </section>

          <!-- Premiações Disponíveis -->
          <section class="rewards-section">
            <h2>Premiações Disponíveis</h2>
            <div id="rewardsList" class="rewards-grid"></div>
          </section>

          <!-- Painel Admin (se for admin) -->
          <section class="admin-section" id="adminSection" style="display: none;">
            <div class="section-header">
              <h2>Painel Administrativo</h2>
            </div>
            
            <div class="admin-panel show">
              <form id="adminForm" class="registration-form">
                <div class="form-group">
                  <label for="customerPhone">Telefone do Cliente</label>
                  <input type="tel" id="customerPhone" placeholder="(11) 99999-9999" required />
                </div>
                
                <div class="form-group">
                  <label for="purchaseAmount">Valor da Compra</label>
                  <div class="input-with-prefix">
                    <span class="prefix">R$</span>
                    <input type="number" id="purchaseAmount" placeholder="0,00" step="0.01" min="1" required />
                  </div>
                </div>
                
                <button type="submit" class="btn btn-primary">
                  <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M12 5v14M5 12h14"></path>
                  </svg>
                  Registrar Compra
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>

      <div id="notification" class="notification"></div>
    `;

    // Load dashboard data
    await this.loadDashboardData();
    this.bindDashboardEvents();
  }

  bindAuthEvents() {
    // Tab switching
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        
        // Update active tab
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Show corresponding form
        document.querySelectorAll('.auth-form').forEach(form => form.classList.remove('active'));
        document.getElementById(`${tabName}Form`).classList.add('active');
      });
    });

    // Login form
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      
      const submitBtn = e.target.querySelector('button[type="submit"]');
      submitBtn.classList.add('loading');
      submitBtn.disabled = true;
      
      const result = await authHelpers.signIn(email, password);
      
      if (!result.success) {
        this.showNotification(result.error, 'error');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
      }
    });

    // Register form
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('registerName').value;
      const phone = document.getElementById('registerPhone').value.replace(/\D/g, '');
      const email = document.getElementById('registerEmail').value;
      const password = document.getElementById('registerPassword').value;
      
      const submitBtn = e.target.querySelector('button[type="submit"]');
      submitBtn.classList.add('loading');
      submitBtn.disabled = true;
      
      const result = await authHelpers.signUp(email, password, name, phone);
      
      if (result.success) {
        this.showNotification('Conta criada com sucesso! Faça login para continuar.', 'success');
        // Switch to login tab
        document.querySelector('[data-tab="login"]').click();
        document.getElementById('loginEmail').value = email;
      } else {
        this.showNotification(result.error, 'error');
      }
      
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    });

    // Phone formatting
    document.getElementById('registerPhone').addEventListener('input', this.formatPhone);
  }

  bindDashboardEvents() {
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await authHelpers.signOut();
    });

    // Admin form (if admin section is visible)
    const adminForm = document.getElementById('adminForm');
    if (adminForm) {
      adminForm.addEventListener('submit', (e) => this.handleAdminPurchase(e));
      document.getElementById('customerPhone').addEventListener('input', this.formatPhone);
    }

    // Check if user is admin (you can modify this logic)
    if (this.isAdmin()) {
      document.getElementById('adminSection').style.display = 'block';
    }
  }

  async loadDashboardData() {
    try {
      const { data: customerData } = await authHelpers.getCustomerData(this.currentUser.id);

      const { data: purchases } = await dbHelpers.getCustomerPurchases(this.currentUser.id);
      this.displayPurchases(purchases || []);

      const { data: rewards } = await dbHelpers.getRewards();
      this.displayRewards(rewards || [], customerData.points);

      this.showNextRewardInfo(rewards || [], customerData.points);

      const { data: ranking } = await dbHelpers.getMonthlyRanking();
      this.displayMonthlyRanking(ranking || [], this.currentUser.id);

      const { data: gifts } = await dbHelpers.getCustomerGifts(this.currentUser.id);
      this.displayGifts(gifts || []);

    } catch (error) {
      this.showNotification('Erro ao carregar dados', 'error');
    }
  }

  displayPurchases(purchases) {
    const container = document.getElementById('purchasesList');
    
    if (purchases.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🛒</div>
          <h3>Nenhuma compra registrada</h3>
          <p>Suas compras aparecerão aqui quando forem registradas.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = purchases.map(purchase => `
      <div class="purchase-item">
        <div class="purchase-info">
          <div class="purchase-amount">R$ ${parseFloat(purchase.amount).toFixed(2)}</div>
          <div class="purchase-date">${new Date(purchase.created_at).toLocaleDateString('pt-BR')}</div>
        </div>
        <div class="purchase-points">+${purchase.points_earned} pts</div>
      </div>
    `).join('');
  }

  displayRewards(rewards, currentPoints) {
    const container = document.getElementById('rewardsList');
    
    container.innerHTML = rewards.map(reward => {
      const canRedeem = currentPoints >= reward.points_required;
      return `
        <div class="reward-card ${canRedeem ? 'available' : 'locked'}">
          <div class="reward-icon">${reward.icon}</div>
          <h3>${reward.name}</h3>
          <p class="reward-points">${reward.points_required} pontos</p>
          <p class="reward-description">${reward.description}</p>
          ${canRedeem ? '<div class="reward-available">✅ Disponível</div>' : '<div class="reward-locked">🔒 Bloqueado</div>'}
        </div>
      `;
    }).join('');
  }

  showNextRewardInfo(rewards, currentPoints) {
    const nextReward = rewards.find(reward => reward.points_required > currentPoints);
    const container = document.getElementById('nextRewardInfo');
    
    if (nextReward) {
      const pointsNeeded = nextReward.points_required - currentPoints;
      const moneyNeeded = pointsNeeded * 5; // R$ 5 por ponto
      
      container.innerHTML = `
        <div class="next-reward-card">
          <h3>🎯 Próxima Premiação</h3>
          <div class="reward-progress">
            <div class="reward-name">${nextReward.icon} ${nextReward.name}</div>
            <div class="progress-info">
              <span>Faltam <strong>${pointsNeeded} pontos</strong></span>
              <span>≈ R$ ${moneyNeeded.toFixed(2)} em compras</span>
            </div>
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${(currentPoints / nextReward.points_required) * 100}%"></div>
            </div>
          </div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="next-reward-card">
          <h3>🏆 Parabéns!</h3>
          <p>Você desbloqueou todas as premiações disponíveis!</p>
        </div>
      `;
    }
  }

  async handleAdminPurchase(e) {
    e.preventDefault();

    const phone = document.getElementById('customerPhone').value.replace(/\D/g, '');
    const amount = parseFloat(document.getElementById('purchaseAmount').value);

    if (!phone || !amount || amount <= 0) {
      this.showNotification('Preencha todos os campos corretamente', 'error');
      return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;

    try {
      const { data: customer, error: customerError } = await dbHelpers.getCustomerByPhone(phone);

      if (customerError || !customer) {
        this.showNotification('Cliente não encontrado', 'error');
        return;
      }

      const result = await dbHelpers.addPurchase(customer.id, amount);

      if (result.success) {
        let message = `Compra registrada! Cliente ganhou ${result.pointsEarned} pontos.`;
        if (result.giftAwarded) {
          message += ' 🎁 Brinde liberado!';
        }
        this.showNotification(message, 'success');
        document.getElementById('adminForm').reset();

        if (customer.id === this.currentUser.id) {
          await this.loadDashboardData();
        }
      } else {
        this.showNotification(result.error, 'error');
      }
    } catch (error) {
      this.showNotification('Erro ao registrar compra', 'error');
    } finally {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
    }
  }

  displayMonthlyRanking(ranking, currentUserId) {
    const container = document.getElementById('monthlyRanking');

    if (!ranking || ranking.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🏆</div>
          <h3>Ranking vazio</h3>
          <p>Ainda não há pontuação este mês. Seja o primeiro!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = ranking.map((customer, index) => {
      const isCurrentUser = customer.id === currentUserId;
      const position = index + 1;
      const medal = position === 1 ? '🥇' : position === 2 ? '🥈' : position === 3 ? '🥉' : `${position}º`;

      return `
        <div class="ranking-item ${isCurrentUser ? 'current-user' : ''} ${position === 1 ? 'top-winner' : ''}">
          <div class="ranking-position">${medal}</div>
          <div class="ranking-info">
            <div class="ranking-name">${customer.name}${isCurrentUser ? ' (Você)' : ''}</div>
            <div class="ranking-phone">${this.formatPhoneDisplay(customer.phone)}</div>
          </div>
          <div class="ranking-points">
            ${customer.monthly_points || 0} pts
            ${position === 1 ? '<span class="winner-badge">🍺 Caixa de Cerveja</span>' : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  displayGifts(gifts) {
    const container = document.getElementById('giftsList');

    if (!gifts || gifts.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🎁</div>
          <h3>Nenhum brinde ainda</h3>
          <p>Faça compras acima de R$ 100 para ganhar brindes automáticos!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = gifts.map(gift => `
      <div class="gift-item ${gift.claimed ? 'claimed' : ''}">
        <div class="gift-icon">🎁</div>
        <div class="gift-info">
          <div class="gift-description">${gift.description}</div>
          <div class="gift-details">
            <span>Compra: R$ ${parseFloat(gift.purchases?.amount || 0).toFixed(2)}</span>
            <span>${new Date(gift.created_at).toLocaleDateString('pt-BR')}</span>
          </div>
        </div>
        <div class="gift-status">
          ${gift.claimed ? '✅ Retirado' : '⏳ Disponível'}
        </div>
      </div>
    `).join('');
  }

  formatPhoneDisplay(phone) {
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 11) {
      return `(${cleaned.substring(0, 2)}) ${cleaned.substring(2, 7)}-${cleaned.substring(7)}`;
    }
    return phone;
  }

  formatPhone(e) {
    let valor = e.target.value.replace(/\D/g, '');
    
    if (valor.length <= 11) {
      valor = valor.replace(/(\d{2})(\d)/, '($1) $2');
      valor = valor.replace(/(\d{4,5})(\d{4})$/, '$1-$2');
    }
    
    e.target.value = valor;
  }

  isAdmin() {
    // Simple admin check - you can modify this logic
    // For now, checking if email contains 'admin' or is a specific email
    return this.currentUser?.email?.includes('admin') || 
           this.currentUser?.email === 'masuke@admin.com';
  }

  showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    if (notification) {
      notification.textContent = message;
      notification.className = `notification ${type} show`;

      setTimeout(() => {
        notification.classList.remove('show');
      }, 4000);
    }
  }
}

// Initialize auth system
document.addEventListener('DOMContentLoaded', () => {
  new AuthManager();
});