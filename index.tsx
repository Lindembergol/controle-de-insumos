import { h, render } from 'preact';
import { useState, useEffect, useCallback, useMemo } from 'preact/hooks';
import htm from 'htm';

const html = htm.bind(h);

// --- LocalStorage DB Helpers ---
const DB_PREFIX = 'controle-insumos-';
const getFromDB = (key) => JSON.parse(localStorage.getItem(DB_PREFIX + key) || '[]');
const saveToDB = (key, data) => localStorage.setItem(DB_PREFIX + key, JSON.stringify(data));

// --- Constants ---
const UNIDADES = ['g', 'ml', 'un', 'kg', 'l'];
const TABS = ['Insumos', 'Pães', 'Lançamento', 'Estoque Geral', 'Relatório', 'Configurações'];

// --- Utility Functions ---
const getTodayDateString = () => new Date().toISOString().split('T')[0];

// --- SVG Icons ---
const Icon = ({ path, className = 'w-5 h-5' }) => html`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className=${className}>
        <path fill-rule="evenodd" d=${path} clip-rule="evenodd" />
    </svg>
`;
const EditIcon = () => html`<${Icon} path="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />`;
const DeleteIcon = () => html`<${Icon} path="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V4a2 2 0 00-2-2H6zm3.707 4.707a1 1 0 00-1.414-1.414L10 9.586 8.707 8.293a1 1 0 00-1.414 1.414L8.586 11l-1.293 1.293a1 1 0 101.414 1.414L10 12.414l1.293 1.293a1 1 0 001.414-1.414L11.414 11l1.293-1.293a1 1 0 000-1.414z" />`;
const PlusIcon = () => html`<${Icon} path="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" />`;
const HistoryIcon = () => html`<${Icon} path="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />`;

// --- Reusable UI Components ---
const Card = ({ children, className = '' }) => html`<div class="bg-white p-6 rounded-xl shadow-md ${className}">${children}</div>`;
const Button = ({ onClick, children, className = '', type = 'button', disabled = false }) => html`
    <button type=${type} onClick=${onClick} disabled=${disabled} class="px-4 py-2 font-semibold text-white rounded-lg shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus-ring-blue ${className} ${disabled ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}">
        ${children}
    </button>
`;
const Input = (props) => html`<input ...${props} class="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm shadow-sm placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 disabled:bg-slate-50 disabled:text-slate-500 disabled:border-slate-200 disabled:shadow-none ${props.className || ''}" />`;
const Select = ({ children, ...props }) => html`<select ...${props} class="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm shadow-sm placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 ${props.className || ''}">${children}</select>`;
const Checkbox = ({ label, ...props }) => html`
    <label class="flex items-center space-x-2">
        <input type="checkbox" ...${props} class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" />
        <span class="text-sm text-slate-700">${label}</span>
    </label>
`;
const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen) return null;
    return html`
        <div class="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4" onClick=${onClose}>
            <div class="bg-white rounded-lg shadow-xl w-full max-w-lg" onClick=${e => e.stopPropagation()}>
                <div class="flex justify-between items-center p-4 border-b">
                    <h3 class="text-lg font-bold text-slate-800">${title}</h3>
                    <button onClick=${onClose} class="text-slate-400 hover:text-slate-600 w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                <div class="p-4">${children}</div>
            </div>
        </div>
    `;
};

// --- Page Components ---

// 1. Insumos
function Produtos({ produtos, setProdutos }) {
    const [form, setForm] = useState({ id: null, nome: '', estoque: '', unidade: 'g', paraInsumosPao: false });
    const [historyProduct, setHistoryProduct] = useState(null);

    const openHistoryModal = (product) => setHistoryProduct(product);
    const closeHistoryModal = () => setHistoryProduct(null);

    const handleInput = (e) => {
        const { name, value, type, checked } = e.target;
        setForm(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.nome || !form.estoque || !form.unidade) {
            alert('Por favor, preencha todos os campos.');
            return;
        }
        setProdutos(prev => {
            if (form.id) {
                return prev.map(p => p.id === form.id ? { ...p, ...form, estoque: Number(form.estoque) } : p);
            }
            return [...prev, { ...form, id: crypto.randomUUID(), estoque: Number(form.estoque), stockHistory: [] }];
        });
        resetForm();
    };

    const handleEdit = (produto) => setForm(produto);
    const handleDelete = (id) => setProdutos(prev => prev.filter(p => p.id !== id));
    const resetForm = () => setForm({ id: null, nome: '', estoque: '', unidade: 'g', paraInsumosPao: false });

    return html`
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <${Card} className="lg:col-span-1">
                <h2 class="text-xl font-bold mb-4">${form.id ? 'Editar Item' : 'Cadastrar Item'}</h2>
                <form onSubmit=${handleSubmit} class="space-y-4">
                    <div>
                        <label for="nome" class="block text-sm font-medium text-slate-700">Nome do Item</label>
                        <${Input} type="text" name="nome" value=${form.nome} onInput=${handleInput} required />
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label for="estoque" class="block text-sm font-medium text-slate-700">Estoque</label>
                            <${Input} type="number" name="estoque" value=${form.estoque} onInput=${handleInput} required min="0" step="any" />
                        </div>
                        <div>
                            <label for="unidade" class="block text-sm font-medium text-slate-700">Unidade</label>
                            <${Select} name="unidade" value=${form.unidade} onChange=${handleInput}>
                                ${UNIDADES.map(u => html`<option value=${u}>${u}</option>`)}
                            </${Select}>
                        </div>
                    </div>
                    <div>
                        <${Checkbox} name="paraInsumosPao" checked=${form.paraInsumosPao} onChange=${handleInput} label="Disponível para Composição de Pão" />
                    </div>
                    <div class="flex items-center space-x-2 pt-2">
                        <${Button} type="submit" className="flex-grow">${form.id ? 'Salvar Alterações' : 'Adicionar Item'}<//>
                        ${form.id && html`<${Button} type="button" onClick=${resetForm} className="bg-gray-500 hover:bg-gray-600">Cancelar<//>`}
                    </div>
                </form>
            <//>
            <${Card} className="lg:col-span-2">
                <h2 class="text-xl font-bold mb-4">Lista de Itens</h2>
                <div class="overflow-x-auto">
                    <table class="w-full text-sm text-left">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-50">
                            <tr>
                                <th class="px-6 py-3">Nome</th>
                                <th class="px-6 py-3">Estoque</th>
                                <th class="px-6 py-3 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${produtos.length > 0 ? produtos.sort((a,b) => a.nome.localeCompare(b.nome)).map(p => html`
                                <tr class="bg-white border-b hover:bg-slate-50">
                                    <td class="px-6 py-4 font-medium">${p.nome}</td>
                                    <td class="px-6 py-4">${p.estoque}${p.unidade}</td>
                                    <td class="px-6 py-4 text-right space-x-1">
                                        <button onClick=${() => openHistoryModal(p)} class="p-1 text-gray-500 hover:text-gray-800" title="Histórico de Estoque"><${HistoryIcon} /></button>
                                        <button onClick=${() => handleEdit(p)} class="p-1 text-blue-600 hover:text-blue-800" title="Editar"><${EditIcon} /></button>
                                        <button onClick=${() => handleDelete(p.id)} class="p-1 text-red-600 hover:text-red-800" title="Excluir"><${DeleteIcon} /></button>
                                    </td>
                                </tr>
                            `) : html`
                                <tr>
                                    <td colspan="3" class="px-6 py-4 text-center text-slate-500">Nenhum item cadastrado.</td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>
            <//>
        </div>
        <${Modal} isOpen=${!!historyProduct} onClose=${closeHistoryModal} title=${`Histórico de Estoque: ${historyProduct?.nome}`}>
            <div class="overflow-y-auto max-h-80">
                <table class="w-full text-sm text-left">
                    <thead class="text-xs text-slate-700 uppercase bg-slate-50 sticky top-0">
                        <tr>
                            <th class="px-4 py-2">Data</th>
                            <th class="px-4 py-2">Estoque Inicial</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${(historyProduct?.stockHistory || []).length > 0 ? (historyProduct?.stockHistory || []).slice().sort((a, b) => b.date.localeCompare(a.date)).map(h => html`
                            <tr class="bg-white border-b">
                                <td class="px-4 py-3">${new Date(h.date + 'T00:00:00').toLocaleDateString('pt-BR')}</td>
                                <td class="px-4 py-3">${h.startingStock.toLocaleString('pt-BR')} ${historyProduct?.unidade}</td>
                            </tr>
                        `) : html `<tr><td colspan="2" class="text-center p-4 text-slate-500">Nenhum histórico encontrado.</td></tr>`}
                    </tbody>
                </table>
            </div>
        </${Modal}>
    `;
}

// 2. Cadastrar Pão
function ReceitasPao({ produtos, receitas, setReceitas }) {
    const [form, setForm] = useState({ id: null, nome: '', composicao: [] });
    const insumosDisponiveis = useMemo(() => produtos.filter(p => p.paraInsumosPao), [produtos]);

    const handleInput = (e) => setForm(prev => ({ ...prev, nome: e.target.value }));

    const handleComposicaoChange = (index, field, value) => {
        const newComposicao = [...form.composicao];
        if (field === 'produtoId') {
            const produtoSelecionado = insumosDisponiveis.find(p => p.id === value);
            newComposicao[index] = { ...newComposicao[index], produtoId: value, nomeProduto: produtoSelecionado.nome, unidade: produtoSelecionado.unidade };
        } else {
            newComposicao[index][field] = value;
        }
        setForm(prev => ({ ...prev, composicao: newComposicao }));
    };

    const addInsumo = () => {
        if (insumosDisponiveis.length === 0) {
            alert('Nenhum produto disponível para composição. Cadastre um produto e marque-o como "Disponível para Composição de Pão".');
            return;
        }
        setForm(prev => ({ ...prev, composicao: [...prev.composicao, { produtoId: '', nomeProduto: '', quantidade: '', unidade: '' }] }));
    };
    
    const removeInsumo = (index) => setForm(prev => ({ ...prev, composicao: prev.composicao.filter((_, i) => i !== index) }));
    
    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.nome || form.composicao.length === 0 || form.composicao.some(c => !c.produtoId || !c.quantidade)) {
            alert('Preencha o nome do pão e ao menos um item com quantidade.');
            return;
        }
        const composicaoFinal = form.composicao.map(c => ({...c, quantidade: Number(c.quantidade)}));

        setReceitas(prev => {
            if (form.id) {
                return prev.map(r => r.id === form.id ? { ...form, composicao: composicaoFinal } : r);
            }
            return [...prev, { ...form, id: crypto.randomUUID(), composicao: composicaoFinal }];
        });
        resetForm();
    };

    const handleEdit = (receita) => setForm(receita);
    const handleDelete = (id) => setReceitas(prev => prev.filter(r => r.id !== id));
    const resetForm = () => setForm({ id: null, nome: '', composicao: [] });

    return html`
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <${Card} className="lg:col-span-1">
                <h2 class="text-xl font-bold mb-4">${form.id ? 'Editar Pão' : 'Cadastrar Pão'}</h2>
                <form onSubmit=${handleSubmit} class="space-y-4">
                    <div>
                        <label for="nome" class="block text-sm font-medium text-slate-700">Nome do Pão</label>
                        <${Input} type="text" name="nome" value=${form.nome} onInput=${handleInput} required />
                    </div>
                    <div>
                        <h3 class="text-lg font-semibold mb-2">Composição</h3>
                        <div class="space-y-3">
                        ${form.composicao.map((item, index) => html`
                            <div key=${index} class="grid grid-cols-12 gap-2 items-center">
                                <div class="col-span-6">
                                    <${Select} value=${item.produtoId} onChange=${(e) => handleComposicaoChange(index, 'produtoId', e.target.value)} required>
                                        <option value="">Selecione item</option>
                                        ${insumosDisponiveis.map(p => html`<option value=${p.id}>${p.nome}</option>`)}
                                    </${Select}>
                                </div>
                                <div class="col-span-4">
                                    <${Input} type="number" placeholder="Qtd" value=${item.quantidade} onInput=${(e) => handleComposicaoChange(index, 'quantidade', e.target.value)} required min="0" step="any" />
                                </div>
                                <div class="col-span-1 text-sm text-slate-600">${item.unidade}</div>
                                <div class="col-span-1">
                                    <button type="button" onClick=${() => removeInsumo(index)} class="p-1 text-red-500 hover:text-red-700"><${DeleteIcon} /></button>
                                </div>
                            </div>
                        `)}
                        </div>
                        <${Button} type="button" onClick=${addInsumo} className="mt-4 w-full bg-blue-100 text-blue-800 hover:bg-blue-200 flex items-center justify-center gap-2">
                            <${PlusIcon} /> Adicionar Item
                        <//>
                    </div>
                     <div class="flex items-center space-x-2 pt-2">
                        <${Button} type="submit" className="flex-grow">${form.id ? 'Salvar Alterações' : 'Adicionar Pão'}<//>
                        ${form.id && html`<${Button} type="button" onClick=${resetForm} className="bg-gray-500 hover:bg-gray-600">Cancelar<//>`}
                    </div>
                </form>
            <//>
            <${Card} className="lg:col-span-2">
                 <h2 class="text-xl font-bold mb-4">Lista de Pães</h2>
                <div class="overflow-x-auto">
                    <table class="w-full text-sm text-left">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-50">
                            <tr>
                                <th class="px-6 py-3">Nome do Pão</th>
                                <th class="px-6 py-3">Composição</th>
                                <th class="px-6 py-3 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                             ${receitas.length > 0 ? receitas.sort((a,b) => a.nome.localeCompare(b.nome)).map(r => html`
                                <tr class="bg-white border-b hover:bg-slate-50">
                                    <td class="px-6 py-4 font-medium">${r.nome}</td>
                                    <td class="px-6 py-4 text-xs">${r.composicao.map(c => `${c.quantidade}${c.unidade} de ${c.nomeProduto}`).join(', ')}</td>
                                    <td class="px-6 py-4 text-right space-x-2">
                                        <button onClick=${() => handleEdit(r)} class="p-1 text-blue-600 hover:text-blue-800"><${EditIcon} /></button>
                                        <button onClick=${() => handleDelete(r.id)} class="p-1 text-red-600 hover:text-red-800"><${DeleteIcon} /></button>
                                    </td>
                                </tr>
                             `) : html`
                                <tr>
                                    <td colspan="3" class="px-6 py-4 text-center text-slate-500">Nenhuma receita de pão cadastrada.</td>
                                </tr>
                             `}
                        </tbody>
                    </table>
                </div>
            <//>
        </div>
    `;
}

// 3. Lançamento
function Lancamento({ produtos, setProdutos, receitas, lancamentos, setLancamentos }) {
    // State for Bread Launch
    const [paoSelecionado, setPaoSelecionado] = useState('');
    const [paoQuantidade, setPaoQuantidade] = useState(1);
    const [comMussarela, setComMussarela] = useState(false);
    
    const ADICIONAL_MUSSARELA = { nome: 'Mussarela', unidade: 'g', estoquePadrao: 5000, quantidadePorPao: 20 };
    const [mussarelaQuantidade, setMussarelaQuantidade] = useState(ADICIONAL_MUSSARELA.quantidadePorPao);

    // State for Individual Item Launch
    const [itemAvulsoId, setItemAvulsoId] = useState('');
    const [itemAvulsoQtd, setItemAvulsoQtd] = useState(1);
    
    const selectedAvulsoItem = useMemo(() => produtos.find(p => p.id === itemAvulsoId), [itemAvulsoId, produtos]);
    const podeLancarAvulso = selectedAvulsoItem && itemAvulsoQtd > 0 && selectedAvulsoItem.estoque >= itemAvulsoQtd;


    const insumosLancamento = useMemo(() => {
        if (!paoSelecionado) return [];
        const receita = receitas.find(r => r.id === paoSelecionado);
        if (!receita) return [];

        const insumosBase = receita.composicao.map(insumo => {
            const produtoEstoque = produtos.find(p => p.id === insumo.produtoId);
            const estoqueAtual = produtoEstoque?.estoque || 0;
            const qtdNecessaria = (insumo.quantidade || 0) * (paoQuantidade || 1);
            return {
                ...insumo,
                qtdNecessaria,
                estoqueAtual,
                temEstoque: estoqueAtual >= qtdNecessaria,
                vaiSerCriado: false,
            };
        });

        if (comMussarela) {
            const produtoMussarela = produtos.find(p => p.nome.toLowerCase() === ADICIONAL_MUSSARELA.nome.toLowerCase());
            const qtdNecessaria = mussarelaQuantidade * (paoQuantidade || 1);
            
            const estoqueDisponivel = produtoMussarela ? produtoMussarela.estoque : ADICIONAL_MUSSARELA.estoquePadrao;
            
            insumosBase.push({
                produtoId: produtoMussarela?.id,
                nomeProduto: ADICIONAL_MUSSARELA.nome,
                unidade: ADICIONAL_MUSSARELA.unidade,
                quantidade: mussarelaQuantidade,
                qtdNecessaria,
                estoqueAtual: produtoMussarela?.estoque ?? ADICIONAL_MUSSARELA.estoquePadrao,
                temEstoque: estoqueDisponivel >= qtdNecessaria,
                isAdicional: true,
                vaiSerCriado: !produtoMussarela,
            });
        }
        return insumosBase;
    }, [paoSelecionado, paoQuantidade, produtos, receitas, comMussarela, mussarelaQuantidade]);

    const handleLancarPao = () => {
        if (!paoSelecionado || paoQuantidade <= 0) {
            alert('Selecione um pão e informe uma quantidade válida.');
            return;
        }

        const temEstoqueSuficiente = insumosLancamento.every(i => i.temEstoque);
        if (!temEstoqueSuficiente) {
             alert(`Estoque insuficiente para um ou mais ingredientes.`);
             return;
        }

        let produtosAtualizados = [...produtos];
        const lancamentoGroupId = crypto.randomUUID();
        const data = getTodayDateString();
        const novosLancamentos = [];
        const receita = receitas.find(r => r.id === paoSelecionado);

        // Auto-create Mussarela if needed
        const mussarelaInfo = insumosLancamento.find(i => i.isAdicional);
        let mussarelaProduto;
        if (mussarelaInfo?.vaiSerCriado) {
            const novaMussarela = {
                id: crypto.randomUUID(),
                nome: ADICIONAL_MUSSARELA.nome,
                estoque: ADICIONAL_MUSSARELA.estoquePadrao,
                unidade: ADICIONAL_MUSSARELA.unidade,
                paraInsumosPao: true,
            };
            produtosAtualizados.push(novaMussarela);
            mussarelaProduto = novaMussarela;
        } else if (mussarelaInfo) {
            mussarelaProduto = produtosAtualizados.find(p => p.id === mussarelaInfo.produtoId);
        }

        // Add main bread launch
        novosLancamentos.push({
            id: crypto.randomUUID(),
            lancamentoGroupId,
            nomeProduto: receita.nome,
            quantidade: Number(paoQuantidade),
            unidade: 'un',
            tipo: 'pao',
            data,
        });

        // Add recipe ingredients launch and update stock
        receita.composicao.forEach(insumo => {
            const qtdSaida = insumo.quantidade * paoQuantidade;
            novosLancamentos.push({
                id: crypto.randomUUID(), lancamentoGroupId, nomeProduto: insumo.nomeProduto,
                quantidade: qtdSaida, unidade: insumo.unidade, tipo: 'ingrediente',
                data, produtoId: insumo.produtoId,
            });
            const produtoIndex = produtosAtualizados.findIndex(p => p.id === insumo.produtoId);
            if (produtoIndex !== -1) produtosAtualizados[produtoIndex].estoque -= qtdSaida;
        });

        // Add mozzarella launch and update stock
        if (comMussarela && mussarelaProduto) {
            const qtdSaida = mussarelaQuantidade * paoQuantidade;
            novosLancamentos.push({
                id: crypto.randomUUID(), lancamentoGroupId, nomeProduto: mussarelaProduto.nome,
                quantidade: qtdSaida, unidade: mussarelaProduto.unidade, tipo: 'adicional',
                data, produtoId: mussarelaProduto.id,
            });
            const produtoIndex = produtosAtualizados.findIndex(p => p.id === mussarelaProduto.id);
            if (produtoIndex !== -1) produtosAtualizados[produtoIndex].estoque -= qtdSaida;
        }

        setLancamentos(prev => [...prev, ...novosLancamentos]);
        setProdutos(produtosAtualizados);
        setPaoSelecionado('');
        setPaoQuantidade(1);
        setComMussarela(false);
        setMussarelaQuantidade(ADICIONAL_MUSSARELA.quantidadePorPao);
        alert(`${paoQuantidade}x ${receita.nome} ${comMussarela ? `com ${mussarelaQuantidade}${ADICIONAL_MUSSARELA.unidade} de Mussarela` : ''} lançado(s) com sucesso!`);
    };
    
    const handleLancarItemAvulso = () => {
        if (!podeLancarAvulso) {
            alert('Selecione um item, quantidade e verifique o estoque.');
            return;
        }
        
        const qtdSaida = Number(itemAvulsoQtd);
        const novoLancamento = {
            id: crypto.randomUUID(),
            produtoId: selectedAvulsoItem.id,
            nomeProduto: selectedAvulsoItem.nome,
            quantidade: qtdSaida,
            unidade: selectedAvulsoItem.unidade,
            tipo: 'avulso',
            data: getTodayDateString(),
        };

        const produtosAtualizados = produtos.map(p => 
            p.id === selectedAvulsoItem.id ? { ...p, estoque: p.estoque - qtdSaida } : p
        );

        setLancamentos(prev => [...prev, novoLancamento]);
        setProdutos(produtosAtualizados);

        alert(`${qtdSaida}${selectedAvulsoItem.unidade} de ${selectedAvulsoItem.nome} lançado(s) com sucesso!`);
        setItemAvulsoId('');
        setItemAvulsoQtd(1);
    };

    const podeLancarPao = paoSelecionado && paoQuantidade > 0 && insumosLancamento.every(i => i.temEstoque);

    return html`
        <div class="max-w-2xl mx-auto space-y-8">
            <${Card}>
                <h2 class="text-xl font-bold mb-4">Lançamento de Pão</h2>
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-slate-700">Selecione seu pão</label>
                        <${Select} value=${paoSelecionado} onChange=${e => {
                             setPaoSelecionado(e.target.value); 
                             setComMussarela(false); 
                             setMussarelaQuantidade(ADICIONAL_MUSSARELA.quantidadePorPao);
                        }}>
                            <option value="">Selecione...</option>
                            ${receitas.map(r => html`<option value=${r.id}>${r.nome}</option>`)}
                        </${Select}>
                    </div>
                     <div>
                        <label class="block text-sm font-medium text-slate-700">Quantidade</label>
                        <${Input} type="number" min="1" value=${paoQuantidade} onInput=${e => setPaoQuantidade(Number(e.target.value) > 0 ? Number(e.target.value) : 1)} />
                    </div>

                    ${paoSelecionado && html`
                        <div class="pt-2 space-y-2">
                             <${Checkbox} name="comMussarela" checked=${comMussarela} onChange=${(e) => setComMussarela(e.target.checked)} label="Adicionar Mussarela?" />
                            ${comMussarela && html`
                                <div class="pl-6">
                                    <label class="block text-sm font-medium text-slate-700">Quantidade de Mussarela (por pão)</label>
                                    <div class="flex items-center gap-2 mt-1">
                                        <${Input} 
                                            type="number" 
                                            min="1" 
                                            value=${mussarelaQuantidade} 
                                            onInput=${e => setMussarelaQuantidade(Number(e.target.value) > 0 ? Number(e.target.value) : 1)} 
                                            className="!mt-0 w-24"
                                        />
                                        <span class="text-sm text-slate-600">${ADICIONAL_MUSSARELA.unidade}</span>
                                    </div>
                                </div>
                            `}
                        </div>
                    `}
                    
                    ${insumosLancamento.length > 0 && paoQuantidade > 0 && html`
                        <div class="mt-4 pt-4 border-t border-slate-200">
                            <h3 class="text-sm font-semibold text-slate-800 mb-2">Impacto no Estoque:</h3>
                            <ul class="text-xs space-y-1">
                                ${insumosLancamento.map(insumo => html`
                                    <li class="flex justify-between items-center p-2 rounded ${insumo.temEstoque ? 'bg-slate-50' : 'bg-red-50'}">
                                        <span class="font-medium">${insumo.nomeProduto} ${insumo.isAdicional ? '(Adicional)' : ''}</span>
                                        <span class="text-right ${insumo.temEstoque ? 'text-slate-600' : 'text-red-600 font-bold'}">
                                            Req: ${insumo.qtdNecessaria.toLocaleString('pt-BR')}${insumo.unidade} <br />
                                            Disp: ${insumo.vaiSerCriado 
                                                ? `(Novo) ${insumo.estoqueAtual.toLocaleString('pt-BR')}${insumo.unidade}`
                                                : `${insumo.estoqueAtual.toLocaleString('pt-BR')}${insumo.unidade}`
                                            }
                                        </span>
                                    </li>
                                `)}
                            </ul>
                        </div>
                    `}

                    <${Button} onClick=${handleLancarPao} className="w-full !mt-6" disabled=${!podeLancarPao}>Lançar Pão<//>
                </div>
            <//>
            <${Card}>
                 <h2 class="text-xl font-bold mb-4">Lançamento de Item Avulso</h2>
                 <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-slate-700">Selecione o Item</label>
                        <${Select} value=${itemAvulsoId} onChange=${e => setItemAvulsoId(e.target.value)}>
                            <option value="">Selecione...</option>
                            ${produtos.sort((a,b) => a.nome.localeCompare(b.nome)).map(p => html`<option value=${p.id}>${p.nome}</option>`)}
                        </${Select}>
                    </div>
                     ${selectedAvulsoItem && html`
                        <div>
                            <label class="block text-sm font-medium text-slate-700">Quantidade</label>
                            <div class="flex items-center gap-2">
                                <${Input} type="number" min="1" value=${itemAvulsoQtd} onInput=${e => setItemAvulsoQtd(Number(e.target.value) > 0 ? Number(e.target.value) : 1)} className="!mt-0 w-32" />
                                <span class="text-sm text-slate-600">${selectedAvulsoItem.unidade}</span>
                            </div>
                        </div>
                        <div class="mt-2 pt-2 border-t border-slate-200 text-xs">
                            <div class="flex justify-between items-center p-2 rounded ${podeLancarAvulso ? 'bg-slate-50' : 'bg-red-50'}">
                                <span class="font-medium">Estoque Atual: ${selectedAvulsoItem.estoque.toLocaleString('pt-BR')}${selectedAvulsoItem.unidade}</span>
                                <span class="${podeLancarAvulso ? 'text-slate-600' : 'text-red-600 font-bold'}">
                                    Necessário: ${itemAvulsoQtd.toLocaleString('pt-BR')}${selectedAvulsoItem.unidade}
                                </span>
                            </div>
                        </div>
                    `}
                    <${Button} onClick=${handleLancarItemAvulso} className="w-full !mt-6" disabled=${!podeLancarAvulso}>Lançar Item<//>
                 </div>
            <//>
        </div>
    `;
}

// 4. Estoque Geral
function EstoqueGeral({ estoque, setEstoque }) {
    const [form, setForm] = useState({ id: null, nome: '', estoque: '', unidade: 'un' });

    const handleInput = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.nome || !form.estoque || !form.unidade) {
            alert('Por favor, preencha todos os campos.');
            return;
        }
        setEstoque(prev => {
            if (form.id) {
                return prev.map(p => p.id === form.id ? { ...form, estoque: Number(form.estoque) } : p);
            }
            return [...prev, { ...form, id: crypto.randomUUID(), estoque: Number(form.estoque) }];
        });
        resetForm();
    };

    const handleEdit = (item) => setForm(item);
    const handleDelete = (id) => setEstoque(prev => prev.filter(p => p.id !== id));
    const resetForm = () => setForm({ id: null, nome: '', estoque: '', unidade: 'un' });

    return html`
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <${Card} className="lg:col-span-1">
                <h2 class="text-xl font-bold mb-4">${form.id ? 'Editar Item' : 'Cadastrar Item'}</h2>
                <form onSubmit=${handleSubmit} class="space-y-4">
                    <div>
                        <label for="nome" class="block text-sm font-medium text-slate-700">Nome do Item</label>
                        <${Input} type="text" name="nome" value=${form.nome} onInput=${handleInput} required />
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label for="estoque" class="block text-sm font-medium text-slate-700">Estoque</label>
                            <${Input} type="number" name="estoque" value=${form.estoque} onInput=${handleInput} required min="0" step="any" />
                        </div>
                        <div>
                            <label for="unidade" class="block text-sm font-medium text-slate-700">Unidade</label>
                            <${Select} name="unidade" value=${form.unidade} onChange=${handleInput}>
                                ${UNIDADES.map(u => html`<option value=${u}>${u}</option>`)}
                            </${Select}>
                        </div>
                    </div>
                    <div class="flex items-center space-x-2 pt-2">
                        <${Button} type="submit" className="flex-grow">${form.id ? 'Salvar Alterações' : 'Adicionar Item'}<//>
                        ${form.id && html`<${Button} type="button" onClick=${resetForm} className="bg-gray-500 hover:bg-gray-600">Cancelar<//>`}
                    </div>
                </form>
            <//>
            <${Card} className="lg:col-span-2">
                <h2 class="text-xl font-bold mb-4">Lista de Itens - Estoque Geral</h2>
                <div class="overflow-x-auto">
                    <table class="w-full text-sm text-left">
                        <thead class="text-xs text-slate-700 uppercase bg-slate-50">
                            <tr>
                                <th class="px-6 py-3">Nome</th>
                                <th class="px-6 py-3">Estoque</th>
                                <th class="px-6 py-3 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${estoque.length > 0 ? estoque.sort((a,b) => a.nome.localeCompare(b.nome)).map(p => html`
                                <tr class="bg-white border-b hover:bg-slate-50">
                                    <td class="px-6 py-4 font-medium">${p.nome}</td>
                                    <td class="px-6 py-4">${p.estoque}${p.unidade}</td>
                                    <td class="px-6 py-4 text-right space-x-2">
                                        <button onClick=${() => handleEdit(p)} class="p-1 text-blue-600 hover:text-blue-800"><${EditIcon} /></button>
                                        <button onClick=${() => handleDelete(p.id)} class="p-1 text-red-600 hover:text-red-800"><${DeleteIcon} /></button>
                                    </td>
                                </tr>
                            `) : html`
                                <tr>
                                    <td colspan="3" class="px-6 py-4 text-center text-slate-500">Nenhum item cadastrado no estoque geral.</td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>
            <//>
        </div>
    `;
}

// 5. Relatório (Lançamentos do Dia)
function Relatorio({ lancamentos, setLancamentos, produtos, setProdutos }) {
    const [dataFiltro, setDataFiltro] = useState(getTodayDateString());

    const lancamentosFiltrados = useMemo(() => {
        const porData = lancamentos.filter(l => l.data === dataFiltro);
        const agregados = new Map();

        porData.forEach(l => {
            const key = l.nomeProduto; // Agrega por nome do produto
            if (!agregados.has(key)) {
                const produtoInfo = produtos.find(p => p.id === l.produtoId || p.nome === l.nomeProduto);
                const estoqueAtual = produtoInfo ? `${produtoInfo.estoque.toLocaleString('pt-BR')} ${produtoInfo.unidade}` : 'N/A';
                agregados.set(key, { ...l, quantidadeTotal: 0, lancamentosOriginais: [], estoqueAtual: estoqueAtual });
            }
            const item = agregados.get(key);
            item.quantidadeTotal += l.quantidade;
            item.lancamentosOriginais.push(l);
             // Prioritize a deletable type as the main type for the aggregated row
            if (l.tipo === 'pao' || l.tipo === 'avulso') {
                item.tipo = l.tipo;
            }
        });
        
        return Array.from(agregados.values()).sort((a,b) => a.nomeProduto.localeCompare(b.nomeProduto));
    }, [lancamentos, dataFiltro, produtos]);
    
    const totalPaesDia = useMemo(() => {
        return lancamentos
            .filter(l => l.data === dataFiltro && l.tipo === 'pao')
            .reduce((total, l) => total + l.quantidade, 0);
    }, [lancamentos, dataFiltro]);

    const handleExcluirLancamentoAgregado = (itemAgregado) => {
        if (!confirm(`Tem certeza que deseja excluir todos os lançamentos de "${itemAgregado.nomeProduto}" para este dia? O estoque dos insumos será revertido.`)) {
            return;
        }

        const idsParaExcluir = new Set(itemAgregado.lancamentosOriginais.map(l => l.id));
        const gruposParaExcluir = new Set(itemAgregado.lancamentosOriginais.filter(l => l.tipo === 'pao').map(l => l.lancamentoGroupId));
        
        const lancamentosParaManter = lancamentos.filter(l => {
            const noGrupo = l.lancamentoGroupId && gruposParaExcluir.has(l.lancamentoGroupId);
            return !idsParaExcluir.has(l.id) && !noGrupo;
        });
        const lancamentosExcluidos = lancamentos.filter(l => {
             const noGrupo = l.lancamentoGroupId && gruposParaExcluir.has(l.lancamentoGroupId);
            return idsParaExcluir.has(l.id) || noGrupo;
        });

        // Reverter estoque
        const produtosAtualizados = [...produtos];
        lancamentosExcluidos.forEach(lancExcluido => {
            if (lancExcluido.produtoId) {
                const produtoIndex = produtosAtualizados.findIndex(p => p.id === lancExcluido.produtoId);
                if (produtoIndex !== -1) {
                    produtosAtualizados[produtoIndex].estoque += lancExcluido.quantidade;
                }
            }
        });
        
        setLancamentos(lancamentosParaManter);
        setProdutos(produtosAtualizados);
    };

    return html`
        <${Card}>
            <div class="flex flex-wrap justify-between items-center mb-4 gap-4">
                <h2 class="text-xl font-bold">Lançamentos do Dia</h2>
                <div>
                    <label for="dataFiltro" class="text-sm font-medium mr-2">Filtrar por data:</label>
                    <${Input} type="date" id="dataFiltro" value=${dataFiltro} onInput=${(e) => setDataFiltro(e.target.value)} />
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-sm text-left">
                    <thead class="text-xs text-slate-700 uppercase bg-slate-50">
                        <tr>
                            <th class="px-6 py-3">Nome</th>
                            <th class="px-6 py-3">Tipo</th>
                            <th class="px-6 py-3">Quantidade Total</th>
                            <th class="px-6 py-3">Estoque Atual</th>
                            <th class="px-6 py-3 text-right">Ação</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${lancamentosFiltrados.length > 0 ? lancamentosFiltrados.map(item => html`
                            <tr class="bg-white border-b hover:bg-slate-50">
                                <td class="px-6 py-4 font-medium">${item.nomeProduto}</td>
                                <td class="px-6 py-4 capitalize">${item.tipo === 'avulso' ? 'Avulso' : item.tipo}</td>
                                <td class="px-6 py-4">${item.quantidadeTotal.toLocaleString('pt-BR')} ${item.unidade}</td>
                                <td class="px-6 py-4 font-semibold ${item.estoqueAtual === 'N/A' ? 'text-slate-400' : ''}">${item.estoqueAtual}</td>
                                <td class="px-6 py-4 text-right">
                                    ${(item.tipo === 'pao' || item.tipo === 'avulso') && html`
                                        <button onClick=${() => handleExcluirLancamentoAgregado(item)} class="p-1 text-red-600 hover:text-red-800" title="Excluir lançamento e reverter estoque">
                                            <${DeleteIcon} />
                                        </button>
                                    `}
                                </td>
                            </tr>
                        `) : html`
                            <tr>
                                <td colspan="5" class="px-6 py-4 text-center text-slate-500">Nenhum lançamento para a data selecionada.</td>
                            </tr>
                        `}
                    </tbody>
                </table>
            </div>
             ${lancamentosFiltrados.length > 0 && html`
                <div class="mt-6 pt-4 border-t border-slate-200 text-right">
                    <p class="text-lg font-bold text-slate-800">
                        Total de pães no dia:
                        <span class="text-blue-600 ml-2">${totalPaesDia.toLocaleString('pt-BR')} un</span>
                    </p>
                </div>
            `}
        <//>
    `;
}

// 6. Configurações
function Configuracoes({ setProdutos, setReceitas, setLancamentos, setEstoqueGeral, appSettings, setAppSettings }) {
    const handleExport = () => {
        try {
            const data = {
                produtos: getFromDB('produtos'),
                receitasPao: getFromDB('receitasPao'),
                lancamentosDiarios: getFromDB('lancamentosDiarios'),
                estoqueGeral: getFromDB('estoqueGeral'),
                appSettings: JSON.parse(localStorage.getItem(DB_PREFIX + 'appSettings') || '{}')
            };
            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `controle-insumos-backup-${getTodayDateString()}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            alert('Dados exportados com sucesso!');
        } catch (error) {
            console.error('Erro ao exportar dados:', error);
            alert('Ocorreu um erro ao exportar os dados.');
        }
    };

    const handleImport = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target.result;
                if (typeof text === 'string') {
                    const data = JSON.parse(text);
                    
                    if (data && 'produtos' in data && 'receitasPao' in data && 'lancamentosDiarios' in data) {
                         if (!confirm('Isso substituirá todos os dados existentes. Deseja continuar?')) {
                            event.target.value = null;
                            return;
                        }
                        setProdutos(data.produtos || []);
                        setReceitas(data.receitasPao || []);
                        setLancamentos(data.lancamentosDiarios || []);
                        setEstoqueGeral(data.estoqueGeral || []);
                        if(data.appSettings) {
                             setAppSettings(data.appSettings);
                        }
                        alert('Dados importados com sucesso!');
                    } else {
                        alert('Arquivo de backup inválido. Verifique o formato do arquivo.');
                    }
                } else {
                    throw new Error('Could not read file as text.');
                }
            } catch (error) {
                console.error('Erro ao importar dados:', error);
                alert('Ocorreu um erro ao ler o arquivo. Certifique-se de que é um JSON válido.');
            } finally {
                event.target.value = null;
            }
        };
        reader.readAsText(file);
    };

    const handleClearAllData = () => {
        if (confirm('ATENÇÃO: Isso apagará TODOS os dados do aplicativo (insumos, pães, estoque geral e lançamentos). Esta ação não pode ser desfeita. Deseja continuar?')) {
            setProdutos([]);
            setReceitas([]);
            setLancamentos([]);
            setEstoqueGeral([]);
            alert('Todos os dados foram apagados.');
        }
    };

    const handleAppNameChange = (e) => {
        setAppSettings(prev => ({ ...prev, companyName: e.target.value }));
    };

    const handleLogoChange = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Por favor, selecione um arquivo de imagem.');
            return;
        }
        if (file.size > 2 * 1024 * 1024) { // 2MB limit
            alert('O arquivo é muito grande. O limite é de 2MB.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            setAppSettings(prev => ({ ...prev, logo: e.target.result }));
        };
        reader.onerror = () => {
             alert('Ocorreu um erro ao ler o arquivo.');
        };
        reader.readAsDataURL(file);
        event.target.value = null;
    };

    const handleRemoveLogo = () => {
        setAppSettings(prev => ({ ...prev, logo: null }));
    };

    return html`
        <${Card} className="max-w-2xl mx-auto">
            <h2 class="text-xl font-bold mb-6 border-b pb-2">Configurações</h2>
            <div class="space-y-8">
                
                <div class="space-y-4">
                    <h3 class="text-lg font-semibold text-slate-800">Personalização</h3>
                    <div class="space-y-2">
                        <label for="appName" class="block text-sm font-medium text-slate-700">Nome da Empresa</label>
                        <${Input} id="appName" type="text" value=${appSettings.companyName} onInput=${handleAppNameChange} />
                    </div>
                     <div class="space-y-2">
                         <label class="block text-sm font-medium text-slate-700">Logo da Empresa</label>
                        <div class="flex items-center gap-4 mt-1">
                            ${appSettings.logo && html`
                                <img src=${appSettings.logo} alt="Logo Preview" class="h-16 w-16 object-contain rounded-md bg-slate-50 p-1 border border-slate-200" />
                            `}
                            <div class="flex flex-col items-start">
                                 <input type="file" id="logo-upload" accept="image/png, image/jpeg, image/svg+xml" onChange=${handleLogoChange} class="hidden" />
                                 <label for="logo-upload" class="px-4 py-2 font-semibold text-white rounded-lg shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus-ring-blue bg-blue-600 hover:bg-blue-700 cursor-pointer">
                                    ${appSettings.logo ? 'Trocar Logo' : 'Enviar Logo'}
                                 </label>
                                 ${appSettings.logo && html`
                                    <button onClick=${handleRemoveLogo} class="mt-2 text-xs text-red-600 hover:underline">Remover logo</button>
                                 `}
                            </div>
                        </div>
                    </div>
                </div>

                <div class="space-y-4 pt-6 border-t">
                    <h3 class="text-lg font-semibold text-slate-800">Gerenciamento de Dados</h3>
                    <div class="flex flex-col sm:flex-row gap-4">
                        <div class="flex-1 space-y-1">
                            <p class="text-sm text-slate-600 mb-2">Salve um backup de todos os seus dados.</p>
                            <${Button} onClick=${handleExport}>Exportar Dados<//>
                        </div>
                        <div class="flex-1 space-y-1">
                            <p class="text-sm text-slate-600 mb-2">Restaure dados a partir de um arquivo.</p>
                            <input type="file" id="import-file" accept=".json,application/json" onChange=${handleImport} class="hidden"/>
                            <label for="import-file" class="inline-block px-4 py-2 font-semibold text-white rounded-lg shadow-sm transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus-ring-blue bg-gray-500 hover:bg-gray-600 cursor-pointer">
                               Importar Dados
                            </label>
                        </div>
                    </div>
                </div>

                <div class="space-y-2 pt-6 border-t border-red-200">
                    <h3 class="text-lg font-semibold text-red-800">Zona de Perigo</h3>
                    <p class="text-sm text-slate-600">Apague permanentemente todos os dados do aplicativo. Esta ação não pode ser desfeita.</p>
                    <${Button} onClick=${handleClearAllData} className="bg-red-600 hover:bg-red-700 focus:ring-red-500">Limpar Todos os Dados<//>
                </div>
            </div>
        <//>
    `;
}

// --- Main App Component ---
function App() {
    const [activeTab, setActiveTab] = useState(TABS[0]);
    
    // Main data states
    const [produtos, setProdutos] = useState(() => getFromDB('produtos'));
    const [receitas, setReceitas] = useState(() => getFromDB('receitasPao'));
    const [lancamentos, setLancamentos] = useState(() => getFromDB('lancamentosDiarios'));
    const [estoqueGeral, setEstoqueGeral] = useState(() => getFromDB('estoqueGeral'));
    const [appSettings, setAppSettings] = useState(() => {
        const saved = localStorage.getItem(DB_PREFIX + 'appSettings');
        return saved ? JSON.parse(saved) : { companyName: 'Controle de Insumos', logo: null };
    });

    // Record starting stock for the day on app load.
    useEffect(() => {
        const todayStr = getTodayDateString();
        setProdutos(currentProdutos => {
            let hasChanges = false;
            const updatedProdutos = currentProdutos.map(p => {
                const history = p.stockHistory || [];
                const hasTodaysRecord = history.some(h => h.date === todayStr);
                if (!hasTodaysRecord) {
                    hasChanges = true;
                    return {
                        ...p,
                        stockHistory: [...history, { date: todayStr, startingStock: p.estoque }]
                    };
                }
                return p;
            });
            return hasChanges ? updatedProdutos : currentProdutos;
        });
    }, []); // Runs once on initial render
    
    // Persist data to localStorage on change
    useEffect(() => saveToDB('produtos', produtos), [produtos]);
    useEffect(() => saveToDB('receitasPao', receitas), [receitas]);
    useEffect(() => saveToDB('lancamentosDiarios', lancamentos), [lancamentos]);
    useEffect(() => saveToDB('estoqueGeral', estoqueGeral), [estoqueGeral]);
    useEffect(() => saveToDB('appSettings', appSettings), [appSettings]);

    const renderActiveTab = () => {
        switch(activeTab) {
            case 'Insumos': return html`<${Produtos} produtos=${produtos} setProdutos=${setProdutos} />`;
            case 'Pães': return html`<${ReceitasPao} produtos=${produtos} receitas=${receitas} setReceitas=${setReceitas} />`;
            case 'Lançamento': return html`<${Lancamento} produtos=${produtos} setProdutos=${setProdutos} receitas=${receitas} lancamentos=${lancamentos} setLancamentos=${setLancamentos} />`;
            case 'Estoque Geral': return html`<${EstoqueGeral} estoque=${estoqueGeral} setEstoque=${setEstoqueGeral} />`;
            case 'Relatório': return html`<${Relatorio} lancamentos=${lancamentos} setLancamentos=${setLancamentos} produtos=${produtos} setProdutos=${setProdutos} />`;
            case 'Configurações': return html`<${Configuracoes} setProdutos=${setProdutos} setReceitas=${setReceitas} setLancamentos=${setLancamentos} setEstoqueGeral=${setEstoqueGeral} appSettings=${appSettings} setAppSettings=${setAppSettings} />`;
            default: return null;
        }
    };

    return html`
        <div class="min-h-screen">
            <header class="bg-blue-600 text-white shadow-lg">
                <div class="container mx-auto px-4 sm:px-6 lg:px-8">
                    <div class="flex items-center justify-between h-16">
                         <div class="flex items-center gap-3">
                            ${appSettings.logo && html`<img src=${appSettings.logo} alt="Logo" class="h-12 w-auto max-w-[120px] object-contain" />`}
                            <h1 class="text-2xl font-bold">${appSettings.companyName}</h1>
                        </div>
                        <nav class="hidden md:flex space-x-1">
                            ${TABS.map(tab => html`
                                <button
                                    onClick=${() => setActiveTab(tab)}
                                    class="px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === tab ? 'bg-blue-700' : 'hover:bg-blue-500'}"
                                >
                                    ${tab}
                                </button>
                            `)}
                        </nav>
                         <div class="md:hidden">
                            <${Select} onChange=${e => setActiveTab(e.target.value)} value=${activeTab} className="bg-blue-700 text-white border-blue-500">
                                ${TABS.map(tab => html`<option value=${tab}>${tab}</option>`)}
                            </${Select}>
                        </div>
                    </div>
                </div>
            </header>
            <main class="container mx-auto p-4 sm:p-6 lg:p-8">
                ${renderActiveTab()}
            </main>
        </div>
    `;
}

render(html`<${App} />`, document.getElementById('root'));