import { Link } from 'react-router-dom'
import { PageHead } from '../components/ui'

export default function NotFound() {
  return (
    <>
      <PageHead title="Pagina nu exista">Adresa accesata nu corespunde niciunei sectiuni din aplicatie.</PageHead>
      <Link to="/" className="btn btn-primary">
        Inapoi la dashboard
      </Link>
    </>
  )
}
