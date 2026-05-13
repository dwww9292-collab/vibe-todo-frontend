import { useEffect, useState } from 'react'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/todos'

function App() {
  const [todos, setTodos] = useState([])
  const [title, setTitle] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [selectedIds, setSelectedIds] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchTodos = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(API_URL)
      if (!res.ok) throw new Error('할일 목록을 불러오지 못했습니다')
      const data = await res.json()
      setTodos(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTodos()
  }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      })
      if (!res.ok) throw new Error('할일 추가에 실패했습니다')
      const newTodo = await res.json()
      setTodos((prev) => [newTodo, ...prev])
      setTitle('')
    } catch (err) {
      setError(err.message)
    }
  }

  const handleToggle = async (todo) => {
    try {
      const res = await fetch(`${API_URL}/${todo._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: todo.title, completed: !todo.completed }),
      })
      if (!res.ok) throw new Error('상태 변경에 실패했습니다')
      const updated = await res.json()
      setTodos((prev) => prev.map((t) => (t._id === updated._id ? updated : t)))
    } catch (err) {
      setError(err.message)
    }
  }

  const startEdit = (todo) => {
    setEditingId(todo._id)
    setEditingTitle(todo.title)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditingTitle('')
  }

  const saveEdit = async (todo) => {
    const trimmed = editingTitle.trim()
    if (!trimmed) return
    try {
      const res = await fetch(`${API_URL}/${todo._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed, completed: todo.completed }),
      })
      if (!res.ok) throw new Error('수정에 실패했습니다')
      const updated = await res.json()
      setTodos((prev) => prev.map((t) => (t._id === updated._id ? updated : t)))
      cancelEdit()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`${API_URL}/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('삭제에 실패했습니다')
      setTodos((prev) => prev.filter((t) => t._id !== id))
      setSelectedIds((prev) => prev.filter((sid) => sid !== id))
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    )
  }

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return
    if (!confirm(`선택한 ${selectedIds.length}개의 할일을 삭제하시겠습니까?`)) return
    try {
      const res = await fetch(API_URL, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds }),
      })
      if (!res.ok) throw new Error('일괄 삭제에 실패했습니다')
      setTodos((prev) => prev.filter((t) => !selectedIds.includes(t._id)))
      setSelectedIds([])
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDeleteAll = async () => {
    if (todos.length === 0) return
    if (!confirm('모든 할일을 삭제하시겠습니까?')) return
    try {
      const res = await fetch(API_URL, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (!res.ok) throw new Error('전체 삭제에 실패했습니다')
      setTodos([])
      setSelectedIds([])
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="app">
      <h1>할일 목록</h1>

      <form className="add-form" onSubmit={handleAdd}>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="새 할일을 입력하세요"
        />
        <button type="submit">추가</button>
      </form>

      {error && <div className="error">{error}</div>}

      <div className="bulk-actions">
        <button
          type="button"
          onClick={handleBulkDelete}
          disabled={selectedIds.length === 0}
        >
          선택 삭제 ({selectedIds.length})
        </button>
        <button
          type="button"
          onClick={handleDeleteAll}
          disabled={todos.length === 0}
        >
          전체 삭제
        </button>
      </div>

      {loading ? (
        <p className="empty">불러오는 중...</p>
      ) : todos.length === 0 ? (
        <p className="empty">할일이 없습니다</p>
      ) : (
        <ul className="todo-list">
          {todos.map((todo) => (
            <li key={todo._id} className={todo.completed ? 'done' : ''}>
              <input
                type="checkbox"
                className="select-box"
                checked={selectedIds.includes(todo._id)}
                onChange={() => toggleSelect(todo._id)}
              />
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => handleToggle(todo)}
              />
              {editingId === todo._id ? (
                <>
                  <input
                    type="text"
                    className="edit-input"
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    autoFocus
                  />
                  <button type="button" onClick={() => saveEdit(todo)}>
                    저장
                  </button>
                  <button type="button" onClick={cancelEdit}>
                    취소
                  </button>
                </>
              ) : (
                <>
                  <span className="title" onDoubleClick={() => startEdit(todo)}>
                    {todo.title}
                  </span>
                  <button type="button" onClick={() => startEdit(todo)}>
                    수정
                  </button>
                  <button type="button" onClick={() => handleDelete(todo._id)}>
                    삭제
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default App
