class LoyaltySystem {
  constructor() {
    this.clientes = this.loadClientes();
    this.adminPanelVisible = false;
    this.init();
  }

  init() {
    this.bindEvents();
    this.mostrarClientes();
  }

  bindEvents() {
    // Formulário de registro
    document.getElementById("form").addEventListener("submit", (e) => this.registrarCompra(e));
    
    // Busca de cliente
    document.getElementById("buscarBtn").addEventListener("click", () => this.buscarCliente());
    document.getElementById("buscarTelefone").addEventListener("keypress", (e) => {
      if (e.key === "Enter") this.buscarCliente();
    });
    
    // Toggle admin panel
    document.getElementById("toggleAdmin").addEventListener("click", () => this.toggleAdminPanel());
    
    // Formatação de telefone
    document.getElementById("telefone").addEventListener("input", (e) => this.formatarTelefone(e));
    document.getElementById("buscarTelefone").addEventListener("input", (e) => this.formatarTelefone(e));
  }

  registrarCompra(e) {
    e.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const telefone = this.limparTelefone(document.getElementById("telefone").value);
    const valorCompra = parseFloat(document.getElementById("valorCompra").value);

    if (!this.validarDados(nome, telefone, valorCompra)) {
      return;
    }

    let cliente = this.clientes.find(c => c.telefone === telefone);

    if (!cliente) {
      cliente = {
        nome,
        telefone,
        pontos: 0,
        totalComprado: 0,
        dataUltimaCompra: new Date().toISOString(),
        historicoCompras: []
      };
      this.clientes.push(cliente);
    }

    // Atualizar dados do cliente
    cliente.nome = nome; // Atualiza o nome caso tenha mudado
    cliente.totalComprado += valorCompra;
    cliente.pontos += Math.floor(valorCompra); // 1 ponto por real
    cliente.dataUltimaCompra = new Date().toISOString();
    cliente.historicoCompras.push({
      valor: valorCompra,
      pontos: Math.floor(valorCompra),
      data: new Date().toISOString()
    });

    this.saveClientes();
    this.mostrarClientes();
    this.mostrarNotificacao(`Compra registrada! ${nome} ganhou ${Math.floor(valorCompra)} pontos.`, 'success');
    
    document.getElementById("form").reset();
  }

  buscarCliente() {
    const telefone = this.limparTelefone(document.getElementById("buscarTelefone").value);
    const resultadoDiv = document.getElementById("resultadoBusca");

    if (!telefone) {
      this.mostrarNotificacao("Digite um telefone para buscar", 'error');
      return;
    }

    const cliente = this.clientes.find(c => c.telefone === telefone);

    if (cliente) {
      resultadoDiv.innerHTML = this.criarCardCliente(cliente);
      resultadoDiv.classList.add('show');
    } else {
      resultadoDiv.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📱</div>
          <h3>Cliente não encontrado</h3>
          <p>Nenhum cliente encontrado com este telefone.</p>
        </div>
      `;
      resultadoDiv.classList.add('show');
    }
  }

  criarCardCliente(cliente) {
    const proximaPremiacaoInfo = this.calcularProximaPremiacao(cliente.pontos);
    
    return `
      <div class="client-info">
        <h3 class="client-name">${cliente.nome}</h3>
        <p class="client-phone">${this.formatarTelefoneExibicao(cliente.telefone)}</p>
        
        <div class="points-display">
          <span class="points-number">${cliente.pontos}</span>
          <span class="points-label">pontos acumulados</span>
        </div>
        
        <p class="total-spent">Total gasto: R$ ${cliente.totalComprado.toFixed(2)}</p>
        
        ${proximaPremiacaoInfo ? `
          <div style="margin-top: 1rem; padding: 1rem; background: #fef3c7; border-radius: 8px; border: 1px solid #f59e0b;">
            <p style="color: #92400e; font-weight: 500;">
              🎯 Faltam apenas ${proximaPremiacaoInfo.pontosRestantes} pontos para ganhar: ${proximaPremiacaoInfo.premio}
            </p>
          </div>
        ` : ''}
      </div>
    `;
  }

  calcularProximaPremiacao(pontosAtuais) {
    const premiacoes = [
      { pontos: 100, premio: "Refrigerante Grátis" },
      { pontos: 250, premio: "Cerveja Premium" },
      { pontos: 500, premio: "Kit Especial" },
      { pontos: 1000, premio: "Desconto 20%" }
    ];

    for (const premiacao of premiacoes) {
      if (pontosAtuais < premiacao.pontos) {
        return {
          pontosRestantes: premiacao.pontos - pontosAtuais,
          premio: premiacao.premio
        };
      }
    }
    return null;
  }

  mostrarClientes() {
    const lista = document.getElementById("listaClientes");
    
    if (this.clientes.length === 0) {
      lista.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">👥</div>
          <h3>Nenhum cliente cadastrado</h3>
          <p>Registre a primeira compra para começar o programa de fidelidade.</p>
        </div>
      `;
      return;
    }

    // Ordenar por pontos (maior para menor)
    const clientesOrdenados = [...this.clientes].sort((a, b) => b.pontos - a.pontos);

    lista.innerHTML = clientesOrdenados.map((cliente, index) => `
      <div class="cliente">
        <div class="cliente-header">
          <div>
            <div class="cliente-name">
              ${index < 3 ? this.getMedalha(index) : ''} ${cliente.nome}
            </div>
            <div class="cliente-phone">${this.formatarTelefoneExibicao(cliente.telefone)}</div>
          </div>
          <div class="points-badge">${cliente.pontos} pts</div>
        </div>
        
        <div class="cliente-stats">
          <div class="stat-item">
            <span class="stat-value">R$ ${cliente.totalComprado.toFixed(2)}</span>
            <span class="stat-label">Total Gasto</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">${cliente.historicoCompras?.length || 1}</span>
            <span class="stat-label">Compras</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  getMedalha(posicao) {
    const medalhas = ['🥇', '🥈', '🥉'];
    return medalhas[posicao] || '';
  }

  toggleAdminPanel() {
    this.adminPanelVisible = !this.adminPanelVisible;
    const panel = document.getElementById("adminPanel");
    const btn = document.getElementById("toggleAdmin");
    
    if (this.adminPanelVisible) {
      panel.classList.add('show');
      btn.textContent = 'Fechar Painel';
    } else {
      panel.classList.remove('show');
      btn.innerHTML = `
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <circle cx="12" cy="16" r="1"></circle>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
        Área Administrativa
      `;
    }
  }

  validarDados(nome, telefone, valorCompra) {
    if (!nome || nome.length < 2) {
      this.mostrarNotificacao("Nome deve ter pelo menos 2 caracteres", 'error');
      return false;
    }

    if (!telefone || telefone.length < 10) {
      this.mostrarNotificacao("Telefone deve ter pelo menos 10 dígitos", 'error');
      return false;
    }

    if (isNaN(valorCompra) || valorCompra <= 0) {
      this.mostrarNotificacao("Valor da compra deve ser maior que zero", 'error');
      return false;
    }

    return true;
  }

  formatarTelefone(e) {
    let valor = e.target.value.replace(/\D/g, '');
    
    if (valor.length <= 11) {
      valor = valor.replace(/(\d{2})(\d)/, '($1) $2');
      valor = valor.replace(/(\d{4,5})(\d{4})$/, '$1-$2');
    }
    
    e.target.value = valor;
  }

  limparTelefone(telefone) {
    return telefone.replace(/\D/g, '');
  }

  formatarTelefoneExibicao(telefone) {
    const limpo = telefone.replace(/\D/g, '');
    if (limpo.length === 11) {
      return limpo.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (limpo.length === 10) {
      return limpo.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }
    return telefone;
  }

  mostrarNotificacao(mensagem, tipo = 'success') {
    const notification = document.getElementById("notification");
    notification.textContent = mensagem;
    notification.className = `notification ${tipo}`;
    notification.classList.add('show');

    setTimeout(() => {
      notification.classList.remove('show');
    }, 4000);
  }

  loadClientes() {
    try {
      const dados = localStorage.getItem('masuke_clientes');
      return dados ? JSON.parse(dados) : [];
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
      return [];
    }
  }

  saveClientes() {
    try {
      localStorage.setItem('masuke_clientes', JSON.stringify(this.clientes));
    } catch (error) {
      console.error('Erro ao salvar clientes:', error);
      this.mostrarNotificacao('Erro ao salvar dados', 'error');
    }
  }
}

// Inicializar o sistema quando a página carregar
document.addEventListener('DOMContentLoaded', () => {
  new LoyaltySystem();
});