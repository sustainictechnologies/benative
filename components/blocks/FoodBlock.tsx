interface FoodItem {
  id:   string
  name: string
}

interface Props {
  data: {
    label?:         string
    title?:         string
    description?:   string
    dishes_label?:  string
    items?:         FoodItem[]
  }
}

export default function FoodBlock({ data }: Props) {
  const items      = data.items      ?? []

  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden">

      {/* 2-column body */}
      <div className="flex flex-col sm:flex-row">
        {/* Left: header info */}
        <div className="sm:w-2/5 p-6 space-y-3 border-b sm:border-b-0 sm:border-r border-stone-100">
          {data.label && (
            <p className="text-xs font-bold uppercase tracking-widest text-green-700">{data.label}</p>
          )}
          {data.title && (
            <h2 className="text-2xl font-bold text-stone-900 leading-tight">{data.title}</h2>
          )}
          {data.description && (
            <div className="space-y-2">
              {(data.description ?? '').split('\n').filter(p => p.trim()).map((para, i) => (
                <p key={i} className="text-sm text-stone-500 leading-relaxed">{para}</p>
              ))}
            </div>
          )}
        </div>

        {/* Right: dish list */}
        <div className="sm:w-3/5 p-6">
          {(data.dishes_label || items.length > 0) && (
            <h3 className="text-base font-bold text-stone-900 mb-4">
              {data.dishes_label || 'Popular Dishes'}
            </h3>
          )}
          <div className="grid grid-cols-3 gap-x-3 gap-y-1">
            {items.map(item => (
              <div key={item.id} className="flex items-start gap-1.5 py-1">
                <span className="text-green-600 text-sm leading-snug shrink-0">•</span>
                <p className="text-sm text-stone-700 leading-snug">{item.name}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
