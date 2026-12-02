import { useState, type FormEvent } from 'react';
import {
  Copy,
  Eye,
  FileText,
  MessageSquare,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { WHATSAPP_VARIABLES } from '../../../data/whatsappSeed';
import { useToast } from '../../../contexts/ToastContext';
import {
  useQuickMessagesQuery,
  useWhatsAppMutationHelper,
  useWhatsAppTemplatesQuery,
} from '../../../hooks/useWhatsApp';
import { MessageTemplateService } from '../../../services/messageTemplateService';
import type {
  QuickMessageCategory,
  QuickMessageItem,
  TemplateCategory,
  WhatsAppTemplateRecord,
} from '../../../types/whatsapp';

interface QuickMessagesAndTemplatesProps {
  mode: 'quick-messages' | 'templates';
}

const QUICK_CATEGORIES: QuickMessageCategory[] = [
  'Saudação',
  'Pedidos',
  'Pagamentos',
  'Entregas',
  'Ofertas',
  'Encerramento',
];

const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Atendimento',
  'Pedidos',
  'Pagamentos',
  'Entregas',
  'Pós-venda',
  'Promoções',
  'Recuperação de carrinho',
  'Datas comemorativas',
];

export function QuickMessagesAndTemplates({ mode }: QuickMessagesAndTemplatesProps) {
  const { showToast } = useToast();
  const mut = useWhatsAppMutationHelper();
  const { data: quickMessages = [] } = useQuickMessagesQuery();
  const { data: templates = [] } = useWhatsAppTemplatesQuery();

  const [search, setSearch] = useState('');
  const [qmTitle, setQmTitle] = useState('');
  const [qmShortcut, setQmShortcut] = useState('');
  const [qmCat, setQmCat] = useState<QuickMessageCategory>('Saudação');
  const [qmContent, setQmContent] = useState('');
  const [editingQmId, setEditingQmId] = useState<string | null>(null);

  const [tplName, setTplName] = useState('');
  const [tplCat, setTplCat] = useState<TemplateCategory>('Atendimento');
  const [tplPurpose, setTplPurpose] = useState('');
  const [tplContent, setTplContent] = useState('');
  const [tplLang, setTplLang] = useState<WhatsAppTemplateRecord['language']>('pt_BR');
  const [tplStatus, setTplStatus] =
    useState<WhatsAppTemplateRecord['demoStatus']>('Rascunho (Demo)');
  const [editingTplId, setEditingTplId] = useState<string | null>(null);

  const handleSaveQuickMessage = (e: FormEvent) => {
    e.preventDefault();
    if (!qmTitle.trim() || !qmContent.trim()) return;
    const item: QuickMessageItem = {
      id: editingQmId || `qm-${Date.now()}`,
      title: qmTitle.trim(),
      category: qmCat,
      shortcut: qmShortcut.trim() || '/atalho',
      content: qmContent.trim(),
      active: true,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    mut.mutate(() => MessageTemplateService.upsertQuickMessage(item), {
      onSuccess: () => {
        setEditingQmId(null);
        setQmTitle('');
        setQmShortcut('');
        setQmContent('');
        showToast('Mensagem rápida salva.', 'success');
      },
    });
  };

  const handleSaveTemplate = (e: FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplContent.trim()) return;
    const usedVars = WHATSAPP_VARIABLES.map((v) => v.token).filter((tok) =>
      tplContent.includes(tok)
    );
    const tpl: WhatsAppTemplateRecord = {
      id: editingTplId || `tpl-${Date.now()}`,
      internalName: tplName.trim(),
      category: tplCat,
      language: tplLang,
      purpose: tplPurpose.trim() || 'Comunicação via WhatsApp Business API.',
      content: tplContent.trim(),
      variables: usedVars,
      demoStatus: tplStatus,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    mut.mutate(() => MessageTemplateService.upsertTemplate(tpl), {
      onSuccess: () => {
        setEditingTplId(null);
        setTplName('');
        setTplPurpose('');
        setTplContent('');
        showToast('Modelo preparado para revisão futura da Meta.', 'success');
      },
    });
  };

  if (mode === 'quick-messages') {
    const filteredQm = quickMessages.filter((q) => {
      const s = search.trim().toLowerCase();
      if (!s) return true;
      return (
        q.title.toLowerCase().includes(s) ||
        q.content.toLowerCase().includes(s) ||
        q.category.toLowerCase().includes(s) ||
        q.shortcut.toLowerCase().includes(s)
      );
    });

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveQuickMessage}
            className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-4 text-xs h-fit"
          >
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Plus size={16} className="text-brand-800" />
              {editingQmId ? 'Editar Mensagem Rápida' : 'Nova Mensagem Rápida'}
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Título *"
                value={qmTitle}
                onChange={(e) => setQmTitle(e.target.value)}
                className="px-3 py-2 rounded-xl border border-stone-200"
              />
              <input
                type="text"
                placeholder="Atalho (ex.: /ola)"
                value={qmShortcut}
                onChange={(e) => setQmShortcut(e.target.value)}
                className="px-3 py-2 rounded-xl border border-stone-200 font-mono"
              />
            </div>

            <select
              value={qmCat}
              onChange={(e) => setQmCat(e.target.value as QuickMessageCategory)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {QUICK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <div className="space-y-1.5">
              <p className="font-semibold text-stone-700">Inserir variáveis dinâmicas:</p>
              <div className="flex flex-wrap gap-1.5">
                {WHATSAPP_VARIABLES.map((v) => (
                  <button
                    key={v.token}
                    type="button"
                    onClick={() => setQmContent((prev) => `${prev}${prev ? ' ' : ''}${v.token}`)}
                    className="px-2 py-1 rounded-lg bg-brand-900/10 text-brand-900 hover:bg-brand-900 hover:text-white text-[11px] font-mono transition-colors cursor-pointer"
                  >
                    {v.token}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              required
              placeholder="Texto da mensagem rápida..."
              value={qmContent}
              onChange={(e) => setQmContent(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-200"
            />

            {qmContent.trim() && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                <p className="font-bold text-emerald-900 flex items-center gap-1">
                  <Eye size={13} /> Pré-visualização antes do envio
                </p>
                <p className="text-emerald-950">
                  {MessageTemplateService.interpolatePreview(qmContent)}
                </p>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-900 text-white font-bold hover:bg-brand-800 cursor-pointer"
            >
              {editingQmId ? 'Atualizar Mensagem' : 'Cadastrar Mensagem Rápida'}
            </button>
          </form>

          <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <MessageSquare size={16} className="text-brand-800" />
                Biblioteca ({filteredQm.length})
              </h3>
              <div className="relative w-64">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Pesquisar..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-stone-200 text-xs"
                />
              </div>
            </div>

            <div className="divide-y divide-stone-100 text-xs">
              {filteredQm.map((qm) => (
                <div key={qm.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-stone-900">{qm.title}</span>
                      <span className="px-2 py-0.5 rounded-md bg-stone-100 font-mono text-[10px]">
                        {qm.shortcut}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-brand-900/10 text-brand-900 text-[10px] font-bold">
                        {qm.category}
                      </span>
                    </div>
                    <p className="text-stone-600">{qm.content}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQmId(qm.id);
                        setQmTitle(qm.title);
                        setQmShortcut(qm.shortcut);
                        setQmCat(qm.category);
                        setQmContent(qm.content);
                      }}
                      className="px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-50 font-semibold cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mut.mutate(() => MessageTemplateService.duplicateQuickMessage(qm.id))
                      }
                      className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 cursor-pointer"
                      title="Duplicar"
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mut.mutate(() => MessageTemplateService.deleteQuickMessage(qm.id))
                      }
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Excluir"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // mode === 'templates' — Modelos para API Oficial Meta
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 flex items-start gap-2.5">
        <ShieldAlert size={18} className="shrink-0 mt-0.5 text-amber-700" />
        <div>
          <strong>Status de Aprovação Meta (Preparação Estrutural):</strong> Os modelos abaixo estão
          formatados para futura submissão à Meta WhatsApp Business Platform via Laravel. Nenhum
          modelo é exibido como aprovado oficialmente pela Meta sem confirmação real de webhook/API.
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveTemplate}
          className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-xs space-y-3.5 text-xs h-fit"
        >
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <FileText size={16} className="text-brand-800" />
            {editingTplId ? 'Editar Modelo Meta' : 'Novo Modelo de Mensagem (Meta)'}
          </h3>

          <input
            type="text"
            required
            placeholder="nome_interno_snake_case *"
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 font-mono"
          />

          <div className="grid grid-cols-2 gap-3">
            <select
              value={tplCat}
              onChange={(e) => setTplCat(e.target.value as TemplateCategory)}
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              {TEMPLATE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={tplLang}
              onChange={(e) =>
                setTplLang(e.target.value as WhatsAppTemplateRecord['language'])
              }
              className="px-3 py-2 rounded-xl border border-stone-200 bg-white"
            >
              <option value="pt_BR">pt_BR (Português)</option>
              <option value="en_US">en_US</option>
              <option value="es">es</option>
            </select>
          </div>

          <input
            type="text"
            placeholder="Finalidade do modelo..."
            value={tplPurpose}
            onChange={(e) => setTplPurpose(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />

          <textarea
            rows={4}
            required
            placeholder="Conteúdo compatível com variáveis Meta ({{1}}, {{2}}, {{nome_cliente}})..."
            value={tplContent}
            onChange={(e) => setTplContent(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200"
          />

          <select
            value={tplStatus}
            onChange={(e) =>
              setTplStatus(e.target.value as WhatsAppTemplateRecord['demoStatus'])
            }
            className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white"
          >
            <option value="Rascunho (Demo)">Rascunho (Demo)</option>
            <option value="Pendente submissão Meta">Pendente submissão Meta</option>
          </select>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-brand-900 text-white font-bold hover:bg-brand-800 cursor-pointer"
          >
            {editingTplId ? 'Salvar Modelo' : 'Cadastrar Modelo'}
          </button>
        </form>

        <div className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100">
            <h3 className="text-sm font-bold text-stone-900">
              Modelos Preparados por Categoria ({templates.length})
            </h3>
          </div>
          <div className="divide-y divide-stone-100 text-xs">
            {templates.map((tpl) => (
              <div key={tpl.id} className="p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-stone-900">
                      {tpl.internalName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-stone-100 text-[10px] font-semibold">
                      {tpl.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      {tpl.demoStatus}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTplId(tpl.id);
                        setTplName(tpl.internalName);
                        setTplCat(tpl.category);
                        setTplPurpose(tpl.purpose);
                        setTplContent(tpl.content);
                        setTplLang(tpl.language);
                        setTplStatus(tpl.demoStatus);
                      }}
                      className="px-2 py-1 rounded-lg border border-stone-200 font-semibold cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mut.mutate(() => MessageTemplateService.deleteTemplate(tpl.id))
                      }
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <p className="text-[11px] text-stone-500">{tpl.purpose}</p>
                <p className="p-2.5 rounded-lg bg-stone-50 border border-stone-200 text-stone-800">
                  {tpl.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
