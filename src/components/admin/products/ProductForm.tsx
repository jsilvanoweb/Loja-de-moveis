import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  CheckCircle2,
  DollarSign,
  Image as ImageIcon,
  Layers,
  Package,
  Plus,
  Ruler,
  Save,
  Star,
  Trash2,
  Truck,
  Upload,
} from 'lucide-react';
import { CATEGORIES } from '../../../data/categories';
import { useAdminCategoriesQuery } from '../../../hooks/useAdminCategories';
import { useAdminSuppliersQuery } from '../../../hooks/useAdminSuppliers';
import type {
  Product,
  ProductStatus,
  ProductVariation,
  ProductVariationType,
} from '../../../types';
import type { ProductUpsertPayload } from '../../../services/productRepository';
import { calculateDiscountPercent, formatCurrencyBRL } from '../../../utils/formatters';
import { readAndCompressImage } from '../../../utils/imageHelpers';
import { useToast } from '../../../contexts/ToastContext';

interface ProductFormProps {
  initialProduct?: Product | null;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (payload: ProductUpsertPayload) => Promise<void>;
}

const ENVIRONMENT_OPTIONS = [
  'Sala de Estar',
  'Sala de Jantar',
  'Sala de TV',
  'Quarto Casal',
  'Suíte',
  'Closet',
  'Home Office',
  'Escritório',
  'Hall de Entrada',
  'Área Gourmet',
  'Varanda Coberta',
];

export function ProductForm({
  initialProduct,
  isSaving,
  onCancel,
  onSubmit,
}: ProductFormProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(initialProduct);

  const [name, setName] = useState(initialProduct?.name ?? '');
  const [sku, setSku] = useState(initialProduct?.sku ?? '');
  const [brand, setBrand] = useState(initialProduct?.brand ?? 'MeuLar Design');
  const [categorySlug, setCategorySlug] = useState(
    initialProduct?.categorySlug ?? CATEGORIES[0].slug
  );
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory ?? '');
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription ?? ''
  );
  const [description, setDescription] = useState(initialProduct?.description ?? '');

  const [status, setStatus] = useState<ProductStatus>(
    initialProduct?.status ?? 'active'
  );
  const [featured, setFeatured] = useState(initialProduct?.featured ?? false);
  const [isLaunch, setIsLaunch] = useState(initialProduct?.isLaunch ?? false);
  const [isPromotion, setIsPromotion] = useState(
    initialProduct?.isPromotion ?? false
  );
  const [installments, setInstallments] = useState(initialProduct?.installments ?? 10);

  // Imagens
  const [gallery, setGallery] = useState<string[]>(
    initialProduct?.gallery.length
      ? initialProduct.gallery
      : initialProduct?.image
        ? [initialProduct.image]
        : []
  );
  const [primaryImage, setPrimaryImage] = useState(
    initialProduct?.image ?? initialProduct?.gallery[0] ?? ''
  );
  const [imageUrlInput, setImageUrlInput] = useState('');

  // Preços
  const [costPrice, setCostPrice] = useState(
    initialProduct ? String(initialProduct.costPrice) : ''
  );
  const [salePrice, setSalePrice] = useState(
    initialProduct ? String(initialProduct.salePrice) : ''
  );
  const [promoPrice, setPromoPrice] = useState(
    initialProduct?.promoPrice ? String(initialProduct.promoPrice) : ''
  );

  // Estoque
  const [stockQuantity, setStockQuantity] = useState(
    initialProduct ? String(initialProduct.stockQuantity) : '10'
  );
  const [minStock, setMinStock] = useState(
    initialProduct ? String(initialProduct.minStock) : '5'
  );
  const [autoOutOfStock, setAutoOutOfStock] = useState(true);

  // Características do móvel
  const [material, setMaterial] = useState(initialProduct?.material ?? '');
  const [color, setColor] = useState(initialProduct?.color ?? '');
  const [heightCm, setHeightCm] = useState(
    initialProduct ? String(initialProduct.heightCm) : ''
  );
  const [widthCm, setWidthCm] = useState(
    initialProduct ? String(initialProduct.widthCm) : ''
  );
  const [depthCm, setDepthCm] = useState(
    initialProduct ? String(initialProduct.depthCm) : ''
  );
  const [weightKg, setWeightKg] = useState(
    initialProduct ? String(initialProduct.weightKg) : ''
  );
  const [recommendedEnvironments, setRecommendedEnvironments] = useState<string[]>(
    initialProduct?.recommendedEnvironments ?? ['Sala de Estar']
  );
  const [assemblyInfo, setAssemblyInfo] = useState(
    initialProduct?.assemblyInfo ?? 'Acompanha manual e kit de ferragens.'
  );
  const [warranty, setWarranty] = useState(initialProduct?.warranty ?? '12 meses');

  // Entrega
  const [shippingWeightKg, setShippingWeightKg] = useState(
    initialProduct ? String(initialProduct.shippingWeightKg) : ''
  );
  const [packageDimensions, setPackageDimensions] = useState(
    initialProduct?.packageDimensions ?? ''
  );
  const [specialDeliveryInfo, setSpecialDeliveryInfo] = useState(
    initialProduct?.specialDeliveryInfo ?? 'Entrega padrão em todo o Brasil.'
  );

  // Variações
  const [variations, setVariations] = useState<ProductVariation[]>(
    initialProduct?.variations ?? []
  );

  // Fornecedores vinculados
  const [primarySupplierId, setPrimarySupplierId] = useState(
    initialProduct?.primarySupplierId ?? ''
  );
  const [alternativeSupplierIds, setAlternativeSupplierIds] = useState<string[]>(
    (initialProduct?.supplierIds ?? []).filter(
      (id) => id !== initialProduct?.primarySupplierId
    )
  );

  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: suppliers = [] } = useAdminSuppliersQuery();

  const { data: dynamicCategories = CATEGORIES } = useAdminCategoriesQuery();
  const categoriesSource = dynamicCategories.length > 0 ? dynamicCategories : CATEGORIES;
  const selectedCategory = categoriesSource.find((c) => c.slug === categorySlug);
  const subcategoryOptions = (selectedCategory?.subcategoryItems ?? [])
    .filter((s) => s.active)
    .map((s) => s.name);

  const parsedSale = Number(salePrice) || 0;
  const parsedCost = Number(costPrice) || 0;
  const parsedPromo = Number(promoPrice) || 0;
  const hasVariations = variations.length > 0;
  const variationsStockSum = variations.reduce(
    (sum, v) => sum + Math.max(0, Number(v.stock) || 0),
    0
  );
  const parsedStock = hasVariations
    ? variationsStockSum
    : Number(stockQuantity) || 0;
  const parsedMinStock = Number(minStock) || 0;

  const calculatedDiscount = useMemo(() => {
    if (!isPromotion || parsedPromo <= 0 || parsedPromo >= parsedSale) return 0;
    return calculateDiscountPercent(parsedSale, parsedPromo);
  }, [isPromotion, parsedPromo, parsedSale]);

  const effectiveFinalPrice =
    isPromotion && parsedPromo > 0 && parsedPromo < parsedSale
      ? parsedPromo
      : parsedSale;

  const estimatedMargin =
    effectiveFinalPrice > 0 && parsedCost > 0
      ? Math.round(((effectiveFinalPrice - parsedCost) / effectiveFinalPrice) * 100)
      : null;

  const isLowStockWarning = parsedStock > 0 && parsedStock <= parsedMinStock;
  const isOutOfStockWarning = parsedStock <= 0;

  async function handleFileUpload(
    e: ChangeEvent<HTMLInputElement>,
    asPrimary: boolean
  ) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      const encoded: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const dataUrl = await readAndCompressImage(files[i]);
        encoded.push(dataUrl);
      }

      setGallery((prev) => {
        const next = [...prev, ...encoded];
        if (asPrimary || !primaryImage) {
          setPrimaryImage(encoded[0]);
        }
        return next;
      });
      showToast(`${encoded.length} imagem(ns) adicionada(s) com pré-visualização.`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao processar imagem.',
        'error'
      );
    } finally {
      e.target.value = '';
    }
  }

  function handleAddImageUrl() {
    const url = imageUrlInput.trim();
    if (!url) return;
    setGallery((prev) => {
      const next = prev.includes(url) ? prev : [...prev, url];
      if (!primaryImage) setPrimaryImage(url);
      return next;
    });
    setImageUrlInput('');
  }

  function handleRemoveImage(imgUrl: string) {
    setGallery((prev) => {
      const next = prev.filter((item) => item !== imgUrl);
      if (primaryImage === imgUrl) {
        setPrimaryImage(next[0] ?? '');
      }
      return next;
    });
  }

  function toggleEnvironment(env: string) {
    setRecommendedEnvironments((prev) =>
      prev.includes(env) ? prev.filter((item) => item !== env) : [...prev, env]
    );
  }

  function handleAddVariation() {
    const idx = variations.length + 1;
    const baseSku = sku.trim() || 'SKU';
    setVariations((prev) => [
      ...prev,
      {
        id: `var-${Date.now()}-${idx}`,
        type: 'Cor',
        name: '',
        sku: `${baseSku}-V${idx}`,
        price: effectiveFinalPrice || parsedSale || 0,
        stock: 5,
      },
    ]);
  }

  function updateVariation<K extends keyof ProductVariation>(
    id: string,
    field: K,
    value: ProductVariation[K]
  ) {
    setVariations((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v))
    );
  }

  async function handleVariationImageUpload(
    id: string,
    e: ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImage(file, 600);
      updateVariation(id, 'image', dataUrl);
    } catch {
      showToast('Não foi possível carregar a imagem da variação.', 'error');
    } finally {
      e.target.value = '';
    }
  }

  function removeVariation(id: string) {
    setVariations((prev) => prev.filter((v) => v.id !== id));
  }

  function validate(): boolean {
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) nextErrors.name = 'Informe o nome do produto.';
    if (!sku.trim()) nextErrors.sku = 'Informe o código SKU.';
    if (!categorySlug) nextErrors.categorySlug = 'Selecione uma categoria.';
    if (!shortDescription.trim()) {
      nextErrors.shortDescription = 'Informe uma descrição curta para a vitrine.';
    }
    if (parsedSale <= 0) {
      nextErrors.salePrice = 'Informe um preço de venda maior que zero.';
    }
    if (isPromotion) {
      if (parsedPromo <= 0) {
        nextErrors.promoPrice = 'Informe o preço promocional.';
      } else if (parsedPromo >= parsedSale) {
        nextErrors.promoPrice =
          'O preço promocional deve ser menor que o preço de venda.';
      }
    }
    if (Number(stockQuantity) < 0 || Number.isNaN(Number(stockQuantity))) {
      nextErrors.stockQuantity = 'A quantidade em estoque não pode ser negativa.';
    }

    const invalidVariation = variations.find(
      (v) => !v.name.trim() || !v.sku.trim() || v.price <= 0
    );
    if (invalidVariation) {
      nextErrors.variations =
        'Preencha nome, SKU e preço maior que zero em todas as variações adicionadas.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) {
      showToast('Revise os campos obrigatórios destacados no formulário.', 'error');
      return;
    }

    const finalStatus: ProductStatus =
      status === 'inactive'
        ? 'inactive'
        : autoOutOfStock && parsedStock <= 0
          ? 'out_of_stock'
          : status;

    await onSubmit({
      name,
      sku,
      brand,
      shortDescription,
      description,
      categorySlug,
      subcategory,
      costPrice: parsedCost,
      salePrice: parsedSale,
      promoPrice: isPromotion && parsedPromo > 0 ? parsedPromo : null,
      stockQuantity: Math.max(0, parsedStock),
      minStock: Math.max(0, parsedMinStock),
      status: finalStatus,
      featured,
      isLaunch,
      isPromotion,
      image: primaryImage || gallery[0] || '',
      gallery,
      material,
      color,
      heightCm: Number(heightCm) || 0,
      widthCm: Number(widthCm) || 0,
      depthCm: Number(depthCm) || 0,
      weightKg: Number(weightKg) || 0,
      recommendedEnvironments,
      assemblyInfo,
      warranty,
      installments,
      shippingWeightKg: Number(shippingWeightKg) || Number(weightKg) || 0,
      packageDimensions,
      specialDeliveryInfo,
      variations,
      primarySupplierId: primarySupplierId || undefined,
      supplierIds: Array.from(
        new Set(
          [primarySupplierId, ...alternativeSupplierIds].filter(Boolean)
        )
      ),
    });
  }

  return (
    <form onSubmit={handleFormSubmit} noValidate className="space-y-6 pb-10">
      {/* Barra superior do formulário */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-stone-200/80 p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 cursor-pointer"
            aria-label="Voltar para lista de produtos"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-brand-950">
              {isEditing ? `Editar Produto: ${initialProduct?.name}` : 'Cadastrar Novo Produto'}
            </h1>
            <p className="text-xs text-stone-500">
              Preencha as seções abaixo para publicar e sincronizar com a loja MeuLar Móveis.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-center">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
          >
            <Save size={16} />
            <span>{isEditing ? 'Salvar Alterações' : 'Cadastrar Produto'}</span>
          </button>
        </div>
      </div>

      {/* 1. Informações Gerais */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
          <Package size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">
            1. Informações Gerais
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Nome do Produto *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex.: Sofá Retrátil 3 Lugares Linho"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                errors.name
                  ? 'border-rose-400 bg-rose-50/40'
                  : 'border-stone-200 focus:border-brand-700'
              }`}
            />
            {errors.name && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.name}</p>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Código SKU *
            </label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value.toUpperCase())}
              placeholder="MLM-SOF-012"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-mono focus:outline-none ${
                errors.sku
                  ? 'border-rose-400 bg-rose-50/40'
                  : 'border-stone-200 focus:border-brand-700'
              }`}
            />
            {errors.sku && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">{errors.sku}</p>
            )}
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Marca ou Fabricante
            </label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="MeuLar Design"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Categoria *
            </label>
            <select
              value={categorySlug}
              onChange={(e) => {
                setCategorySlug(e.target.value);
                setSubcategory('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-brand-700"
            >
              {categoriesSource.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                  {!cat.active ? ' (Inativa)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Subcategoria
            </label>
            <select
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-brand-700"
            >
              <option value="">Sem subcategoria</option>
              {subcategoryOptions.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
              {subcategory && !subcategoryOptions.includes(subcategory) && (
                <option value={subcategory}>{subcategory}</option>
              )}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Status de Publicação
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-brand-700"
            >
              <option value="active">Ativo (visível na loja)</option>
              <option value="inactive">Inativo (oculto para clientes)</option>
              <option value="out_of_stock">Esgotado</option>
            </select>
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Descrição Curta *
            </label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Resumo de 1 linha exibido na vitrine e busca"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                errors.shortDescription
                  ? 'border-rose-400 bg-rose-50/40'
                  : 'border-stone-200 focus:border-brand-700'
              }`}
            />
            {errors.shortDescription && (
              <p className="text-[11px] text-rose-600 font-medium mt-1">
                {errors.shortDescription}
              </p>
            )}
          </div>

          <div className="md:col-span-12">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Descrição Completa
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhe acabamentos, diferenciais, espumas, madeiras e cuidados..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>
        </div>

        {/* Selos comerciais */}
        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-stone-100 text-xs font-semibold text-stone-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="rounded border-stone-300 text-brand-900"
            />
            <span>Marcar como Destaque (exibe na Home)</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isLaunch}
              onChange={(e) => setIsLaunch(e.target.checked)}
              className="rounded border-stone-300 text-brand-900"
            />
            <span>Marcar como Lançamento</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isPromotion}
              onChange={(e) => setIsPromotion(e.target.checked)}
              className="rounded border-stone-300 text-brand-900"
            />
            <span>Em Promoção (exibe desconto)</span>
          </label>
        </div>
      </section>

      {/* 2. Imagens */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
          <ImageIcon size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">2. Imagens do Produto</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Upload Imagem Principal
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-brand-700/50 bg-brand-50/50 hover:bg-brand-50 text-xs font-bold text-brand-900 cursor-pointer">
              <Upload size={15} />
              <span>Enviar Principal</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileUpload(e, true)}
                className="hidden"
              />
            </label>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1.5">
              Imagens Adicionais
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-stone-700 cursor-pointer">
              <Upload size={15} />
              <span>Adicionar Galeria</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFileUpload(e, false)}
                className="hidden"
              />
            </label>
          </div>

          <div className="md:col-span-6 flex gap-2">
            <div className="flex-1">
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Ou adicionar por URL de imagem
              </label>
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
            <button
              type="button"
              onClick={handleAddImageUrl}
              className="self-end px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-900 text-white text-xs font-bold cursor-pointer"
            >
              Adicionar
            </button>
          </div>
        </div>

        {/* Pré-visualização */}
        {gallery.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {gallery.map((imgUrl, idx) => {
              const isMain = primaryImage === imgUrl;
              return (
                <div
                  key={`${idx}-${imgUrl.slice(0, 24)}`}
                  className={`relative rounded-xl overflow-hidden border-2 bg-stone-50 group ${
                    isMain ? 'border-brand-900' : 'border-stone-200'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`Prévia ${idx + 1}`}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  {isMain && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-brand-900 text-gold-400 text-[10px] font-bold">
                      Principal
                    </span>
                  )}
                  <div className="p-1.5 flex items-center justify-between gap-1 bg-white">
                    <button
                      type="button"
                      onClick={() => setPrimaryImage(imgUrl)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-md cursor-pointer ${
                        isMain
                          ? 'text-brand-900 bg-brand-50'
                          : 'text-stone-600 hover:bg-stone-100'
                      }`}
                    >
                      <Star size={11} className="inline mr-1" />
                      {isMain ? 'Principal' : 'Usar capa'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(imgUrl)}
                      aria-label="Remover imagem"
                      className="p-1 rounded-md text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-stone-200 p-6 text-center text-xs text-stone-400">
            Nenhuma imagem selecionada ainda. Envie fotos do produto ou informe uma URL.
          </div>
        )}
      </section>

      {/* 3. Preços & 4. Estoque */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
            <DollarSign size={18} className="text-brand-900" />
            <h2 className="text-base font-extrabold text-stone-900">3. Preços</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Preço de Custo (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                placeholder="0,00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Preço de Venda * (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={salePrice}
                onChange={(e) => setSalePrice(e.target.value)}
                placeholder="2499.00"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none ${
                  errors.salePrice
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-stone-200 focus:border-brand-700'
                }`}
              />
              {errors.salePrice && (
                <p className="text-[11px] text-rose-600 font-medium mt-1">
                  {errors.salePrice}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Preço Promocional (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={!isPromotion}
                value={promoPrice}
                onChange={(e) => setPromoPrice(e.target.value)}
                placeholder={isPromotion ? '1999.00' : 'Ative promoção'}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none disabled:bg-stone-100 disabled:text-stone-400 ${
                  errors.promoPrice
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-stone-200 focus:border-brand-700'
                }`}
              />
              {errors.promoPrice && (
                <p className="text-[11px] text-rose-600 font-medium mt-1">
                  {errors.promoPrice}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-cream-50 border border-cream-200 rounded-xl p-3.5 text-xs">
            <div>
              <span className="text-stone-500 block">Desconto Calculado</span>
              <strong className="text-base font-extrabold text-brand-900">
                {calculatedDiscount > 0 ? `${calculatedDiscount}% OFF` : '0%'}
              </strong>
            </div>
            <div>
              <span className="text-stone-500 block">Preço Final na Loja</span>
              <strong className="text-base font-extrabold text-stone-900">
                {formatCurrencyBRL(effectiveFinalPrice)}
              </strong>
            </div>
            <div>
              <span className="text-stone-500 block">Parcelamento / Margem</span>
              <strong className="text-stone-800">
                {installments}x sem juros
                {estimatedMargin !== null ? ` • ${estimatedMargin}% margem` : ''}
              </strong>
            </div>
          </div>

          <div className="w-40">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Parcelas sem juros
            </label>
            <select
              value={installments}
              onChange={(e) => setInstallments(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-stone-200 text-xs font-semibold bg-white"
            >
              {[1, 3, 6, 10, 12].map((n) => (
                <option key={n} value={n}>
                  Até {n}x sem juros
                </option>
              ))}
            </select>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
            <Boxes size={18} className="text-brand-900" />
            <h2 className="text-base font-extrabold text-stone-900">4. Estoque</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Quantidade Disponível *
              </label>
              <input
                type="number"
                min="0"
                disabled={hasVariations}
                value={hasVariations ? String(variationsStockSum) : stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none disabled:bg-stone-100 disabled:text-stone-600 ${
                  errors.stockQuantity
                    ? 'border-rose-400 bg-rose-50/40'
                    : 'border-stone-200 focus:border-brand-700'
                }`}
              />
              {hasVariations && (
                <p className="text-[11px] text-brand-800 font-medium mt-1">
                  Soma automática das {variations.length} variações.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Estoque Mínimo
              </label>
              <input
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoOutOfStock}
              onChange={(e) => setAutoOutOfStock(e.target.checked)}
              className="rounded border-stone-300 text-brand-900"
            />
            <span>Marcar automaticamente como "Esgotado" quando estoque for 0</span>
          </label>

          {isOutOfStockWarning ? (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>
                <strong>Produto esgotado:</strong> quantidade igual a zero.
              </span>
            </div>
          ) : isLowStockWarning ? (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>
                <strong>Alerta de estoque baixo:</strong> quantidade atual ({parsedStock}) está igual ou abaixo do mínimo ({parsedMinStock}).
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>Estoque em nível saudável ({parsedStock} unidades disponíveis).</span>
            </div>
          )}
        </section>
      </div>

      {/* 5. Características do Móvel */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
          <Ruler size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">
            5. Características do Móvel
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-stone-700 mb-1">Material</label>
            <input
              type="text"
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder="Madeira Maciça e Linho"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-stone-700 mb-1">Cor</label>
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Bege Areia"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Garantia
            </label>
            <input
              type="text"
              value={warranty}
              onChange={(e) => setWarranty(e.target.value)}
              placeholder="12 meses"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Peso (kg)</label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="45"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Altura (cm)
            </label>
            <input
              type="number"
              min="0"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              placeholder="92"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Largura (cm)
            </label>
            <input
              type="number"
              min="0"
              value={widthCm}
              onChange={(e) => setWidthCm(e.target.value)}
              placeholder="220"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Profundidade (cm)
            </label>
            <input
              type="number"
              min="0"
              value={depthCm}
              onChange={(e) => setDepthCm(e.target.value)}
              placeholder="105"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Informações de Montagem
            </label>
            <input
              type="text"
              value={assemblyInfo}
              onChange={(e) => setAssemblyInfo(e.target.value)}
              placeholder="Ex.: Requer montagem simples; manual incluso"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-bold text-stone-700 mb-2">
            Ambientes Indicados
          </span>
          <div className="flex flex-wrap gap-2">
            {ENVIRONMENT_OPTIONS.map((env) => {
              const selected = recommendedEnvironments.includes(env);
              return (
                <button
                  key={env}
                  type="button"
                  onClick={() => toggleEnvironment(env)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-brand-900 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {env}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Entrega */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
          <Truck size={18} className="text-brand-900" />
          <h2 className="text-base font-extrabold text-stone-900">6. Entrega e Frete</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Peso para Frete (kg)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={shippingWeightKg}
              onChange={(e) => setShippingWeightKg(e.target.value)}
              placeholder="48"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Dimensões da Embalagem
            </label>
            <input
              type="text"
              value={packageDimensions}
              onChange={(e) => setPackageDimensions(e.target.value)}
              placeholder="225 x 110 x 80 cm"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Montagem / Entrega Especial
            </label>
            <input
              type="text"
              value={specialDeliveryInfo}
              onChange={(e) => setSpecialDeliveryInfo(e.target.value)}
              placeholder="Entrega agendada, içamento, etc."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-brand-700"
            />
          </div>
        </div>
      </section>

      {/* 7. Variações */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2.5">
            <Layers size={18} className="text-brand-900" />
            <div>
              <h2 className="text-base font-extrabold text-stone-900">
                7. Variações do Produto
              </h2>
              <p className="text-xs text-stone-500">
                Cadastre cores, tamanhos ou modelos com SKU, preço, estoque e imagem próprios.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddVariation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-900 text-xs font-bold cursor-pointer self-start sm:self-auto"
          >
            <Plus size={15} />
            <span>Adicionar Variação</span>
          </button>
        </div>

        {errors.variations && (
          <p className="text-xs text-rose-600 font-semibold">{errors.variations}</p>
        )}

        {variations.length === 0 ? (
          <p className="text-xs text-stone-400 py-4 text-center">
            Nenhuma variação cadastrada. Clique em "Adicionar Variação" se este móvel possuir cores, tamanhos ou modelos distintos.
          </p>
        ) : (
          <div className="space-y-3">
            {variations.map((variation) => (
              <div
                key={variation.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3.5 rounded-xl bg-stone-50 border border-stone-200/80"
              >
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-stone-500 mb-1">
                    Tipo
                  </label>
                  <select
                    value={variation.type}
                    onChange={(e) =>
                      updateVariation(
                        variation.id,
                        'type',
                        e.target.value as ProductVariationType
                      )
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white text-xs font-semibold"
                  >
                    <option value="Cor">Cor</option>
                    <option value="Tamanho">Tamanho</option>
                    <option value="Modelo">Modelo</option>
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold text-stone-500 mb-1">
                    Nome da Variação *
                  </label>
                  <input
                    type="text"
                    value={variation.name}
                    onChange={(e) => updateVariation(variation.id, 'name', e.target.value)}
                    placeholder="Ex.: Linho Verde"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-stone-500 mb-1">
                    SKU *
                  </label>
                  <input
                    type="text"
                    value={variation.sku}
                    onChange={(e) =>
                      updateVariation(variation.id, 'sku', e.target.value.toUpperCase())
                    }
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-stone-500 mb-1">
                    Preço (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={variation.price}
                    onChange={(e) =>
                      updateVariation(variation.id, 'price', Number(e.target.value))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                  />
                </div>

                <div className="md:col-span-1">
                  <label className="block text-[10px] font-bold text-stone-500 mb-1">
                    Estoque
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={variation.stock}
                    onChange={(e) =>
                      updateVariation(variation.id, 'stock', Number(e.target.value))
                    }
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white text-xs"
                  />
                </div>

                <div className="md:col-span-2 flex items-end justify-between gap-2 pt-3 md:pt-0">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-[11px] font-semibold text-stone-700 cursor-pointer">
                    {variation.image ? (
                      <img
                        src={variation.image}
                        alt=""
                        className="w-5 h-5 rounded object-cover"
                      />
                    ) : (
                      <Upload size={12} />
                    )}
                    <span>Foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleVariationImageUpload(variation.id, e)}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => removeVariation(variation.id)}
                    aria-label="Remover variação"
                    className="p-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 8. Fornecedores Vinculados */}
      <section className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="border-b border-stone-100 pb-3">
          <h2 className="text-base font-extrabold text-stone-900">
            8. Fornecedores Vinculados
          </h2>
          <p className="text-xs text-stone-500">
            Defina o fornecedor principal e fornecedores alternativos para reposição.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Fornecedor Principal
            </label>
            <select
              value={primarySupplierId}
              onChange={(e) => {
                const nextPrimary = e.target.value;
                setPrimarySupplierId(nextPrimary);
                setAlternativeSupplierIds((prev) =>
                  prev.filter((id) => id !== nextPrimary)
                );
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white text-sm"
            >
              <option value="">Nenhum fornecedor principal</option>
              {suppliers.map((sup) => (
                <option key={sup.id} value={sup.id}>
                  {sup.tradeName}
                  {sup.status === 'inactive' ? ' (Inativo)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-7">
            <span className="block text-xs font-bold text-stone-700 mb-1.5">
              Fornecedores Alternativos
            </span>
            <div className="flex flex-wrap gap-2">
              {suppliers
                .filter((s) => s.id !== primarySupplierId)
                .map((sup) => {
                  const selected = alternativeSupplierIds.includes(sup.id);
                  return (
                    <button
                      key={sup.id}
                      type="button"
                      onClick={() =>
                        setAlternativeSupplierIds((prev) =>
                          prev.includes(sup.id)
                            ? prev.filter((id) => id !== sup.id)
                            : [...prev, sup.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-brand-900 text-white border-brand-900'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-brand-700'
                      }`}
                    >
                      {sup.tradeName}
                      {sup.status === 'inactive' ? ' (Inativo)' : ''}
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      </section>

      {/* Rodapé de ações */}
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs sm:text-sm font-semibold text-stone-700 cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-900 hover:bg-brand-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-md cursor-pointer"
        >
          <Save size={16} />
          <span>{isEditing ? 'Salvar Alterações' : 'Publicar Produto'}</span>
        </button>
      </div>
    </form>
  );
}
