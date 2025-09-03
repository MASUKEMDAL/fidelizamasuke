let clientes = [];

document.getElementById("form").addEventListener("submit", function (e) {
  e.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const telefone = document.getElementById("telefone").value.trim();
  const valorCompra = parseFloat(document.getElementById("valorCompra").value);

  if (!nome || !telefone || isNaN(valorCompra)) {
    alert("Preencha todos os campos corretamente.");
    return;
  }

  let cliente = clientes.find(c => c.telefone === telefone);

  if (!cliente) {
    cliente = {
      nome,
      telefone,
      pontos: 0,
      totalComprado: 0
    };
    clientes.push(cliente);
  }

  cliente.totalComprado += valorCompra;
  cliente.pontos += Math.floor(valorCompra); // 1 ponto por real

  mostrarClientes();
  document.getElementById("form").reset();
});

function mostrarClientes() {
  const lista = document.getElementById("listaClientes");
  lista.innerHTML = "";

  clientes.forEach(c => {
    const div = document.createElement("div");
    div.classList.add("cliente");
    div.innerHTML = `
      <strong>${c.nome}</strong> <br/>
      Telefone: ${c.telefone}<br/>
      Total Comprado: R$${c.totalComprado.toFixed(2)}<br/>
      Pontos: <strong>${c.pontos}</strong>
    `;
    lista.appendChild(div);
  });
}
