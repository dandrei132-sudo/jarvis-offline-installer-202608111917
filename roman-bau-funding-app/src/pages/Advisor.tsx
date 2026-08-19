import { useState } from 'react'
import { Card, PageHead } from '../components/ui'
import { useCashFlowInputs, useCompany, useFunding, useInvestments } from '../hooks/useAppData'
import { EXAMPLE_QUESTIONS, ask, type AdvisorAnswer } from '../features/advisor/aiAdvisor'

interface Message {
  id: string
  role: 'user' | 'advisor'
  text?: string
  answer?: AdvisorAnswer
}

export default function Advisor() {
  const company = useCompany()
  const funding = useFunding()
  const investments = useInvestments()
  const cashflow = useCashFlowInputs()
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])

  const submit = (question: string) => {
    const q = question.trim()
    if (!q) return
    const answer = ask(q, { company, funding, investments, cashflow })
    setMessages((m) => [
      ...m,
      { id: `u-${Date.now()}`, role: 'user', text: q },
      { id: `a-${Date.now()}`, role: 'advisor', answer },
    ])
    setInput('')
  }

  return (
    <>
      <PageHead title="Consilier">
        Motor de analiza determinist. Raspunde exclusiv din profilul firmei, baza de finantari si calculatoarele din
        aplicatie — fara internet, fara API extern, fara ghicit.
      </PageHead>

      <div className="alert alert-info small" style={{ marginBottom: '1rem' }}>
        Acesta NU este un chatbot generativ. Este un set de reguli care citeste datele tale locale si aplica formule.
        Daca nu poate raspunde din date verificabile, spune explicit <strong>NEVERIFICAT</strong> si iti arata ce
        lipseste — nu inventeaza un raspuns plauzibil.
      </div>

      <Card title="Intrebari pe care le pot analiza">
        <div className="btn-group">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button key={q} className="chip" onClick={() => submit(q)}>
              {q}
            </button>
          ))}
        </div>
      </Card>

      <Card title="Conversatie">
        {messages.length === 0 ? (
          <p className="small muted">
            Pune o intrebare sau apasa unul dintre exemplele de mai sus. Raspunsurile folosesc cifrele tale reale din
            simulator si din planificatorul de investitii.
          </p>
        ) : (
          <div className="chat-log">
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="chat-msg user">
                  <div className="chat-bubble">{m.text}</div>
                </div>
              ) : (
                <div key={m.id} className="chat-msg">
                  <div className="chat-bubble">
                    <strong className="small">{m.answer?.title}</strong>
                    {m.answer?.unanswered ? (
                      <div className="alert alert-warn small" style={{ marginTop: '0.5rem' }}>
                        {m.answer.unanswered}
                      </div>
                    ) : (
                      <>
                        <div className="stack-sm" style={{ marginTop: '0.5rem' }}>
                          {m.answer?.body.map((p, idx) => (
                            <p key={idx} className="small" style={{ margin: 0 }}>
                              {p}
                            </p>
                          ))}
                        </div>
                        {m.answer && m.answer.sources.length > 0 && (
                          <>
                            <div className="divider" />
                            <span className="tiny muted">Surse locale: {m.answer.sources.join(' · ')}</span>
                          </>
                        )}
                        {m.answer?.usesUnverifiedData && (
                          <div style={{ marginTop: '0.5rem' }}>
                            <span className="badge badge-demo">DEMO / NEVERIFICAT</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ),
            )}
          </div>
        )}

        <div className="chat-input-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit(input)
            }}
            placeholder="Scrie o intrebare despre finantare, investitii sau lichiditate..."
          />
          <button className="btn btn-primary" onClick={() => submit(input)}>
            Intreaba
          </button>
        </div>
        {messages.length > 0 && (
          <button className="btn btn-sm" style={{ marginTop: '0.75rem' }} onClick={() => setMessages([])}>
            Sterge conversatia
          </button>
        )}
      </Card>
    </>
  )
}
