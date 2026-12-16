import { createContext, useContext, useState } from 'react'

const DEFAULT_CONDITIONS = {
  motif: 'Floral',
  region: 'Telangana',
  colors: ['#681C2B', '#C6A15B', '#1B4D3E'],
  symmetry: 'Horizontal',
  pattern_density: 'Medium',
}

const WorkflowContext = createContext({
  conditions: DEFAULT_CONDITIONS,
  setConditions: () => {},
  job: null,
  setJob: () => {},
  selectedVariation: null,
  setSelectedVariation: () => {},
  selectedProduct: 'Saree',
  setSelectedProduct: () => {},
  selectedRegion: 'Telangana (Pochampally)',
  setSelectedRegion: () => {},
})

export function WorkflowProvider({ children }) {
  const [conditions, setConditions] = useState(DEFAULT_CONDITIONS)
  const [job, setJob] = useState(null)
  const [selectedVariation, setSelectedVariation] = useState(null)
  const [selectedProduct, setSelectedProduct] = useState('Saree')
  const [selectedRegion, setSelectedRegion] = useState('Telangana (Pochampally)')

  return (
    <WorkflowContext.Provider
      value={{
        conditions,
        setConditions,
        job,
        setJob,
        selectedVariation,
        setSelectedVariation,
        selectedProduct,
        setSelectedProduct,
        selectedRegion,
        setSelectedRegion,
      }}
    >
      {children}
    </WorkflowContext.Provider>
  )
}

export function useWorkflow() {
  return useContext(WorkflowContext)
}
