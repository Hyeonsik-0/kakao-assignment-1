import { useState } from 'react'

interface Props {
  onAdd: (text: string) => string | null
}

export default function TodoInput({ onAdd }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  const handleAdd = () => {
    const err = onAdd(text.trim())
    if (err) {
      setError(err)
    } else {
      setText('')
      setError('')
    }
  }

  return (
    <div className="mb-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            if (error) setError('')
          }}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && handleAdd()}
          placeholder="할 일을 입력하세요"
          maxLength={100}
          className="flex-1 px-4 py-3 text-base rounded-xl outline-none bg-white shadow-sm focus:ring-2 focus:ring-[#7711D2]/50 transition-all"
        />
        <button
          onClick={handleAdd}
          className="px-5 py-3 text-sm font-semibold bg-[#7711D2] text-white rounded-xl hover:bg-[#692C9E] active:scale-[0.97] transition-all whitespace-nowrap"
        >
          추가
        </button>
      </div>
      {error && <p className="text-xs text-red-600 mt-1 pl-1">{error}</p>}
    </div>
  )
}
