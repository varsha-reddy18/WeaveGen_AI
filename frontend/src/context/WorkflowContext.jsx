import { createContext, useContext, useEffect, useState } from 'react'

const STORAGE_KEY = 'weavegen_workflow_v1'

const DEFAULT_CONDITIONS = {
  motif: 'Floral',
  region: 'Telangana',
  colors: ['#681C2B', '#C6A15B', '#FAF6EF', '#1B4D3E'],
  symmetry: 'Horizontal',
  pattern_density: 'Medium',
  engine: 'composer',
}

function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const WorkflowContext = createContext({
  conditions: DEFAULT_CONDITIONS,
  setConditions: () => {},
  designSpec: null,
  setDesignSpec: () => {},
  initialDesignSpec: null,
  setInitialDesignSpec: () => {},
  baseImageUrl: null,
  setBaseImageUrl: () => {},
  sourceType: 'dataset',
  setSourceType: () => {},
  datasetSampleMeta: null,
  setDatasetSampleMeta: () => {},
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
  const stored = readStored()
  const [conditions, setConditions] = useState(stored?.conditions || DEFAULT_CONDITIONS)
  const [designSpec, setDesignSpec] = useState(stored?.designSpec || null)
  const [initialDesignSpec, setInitialDesignSpec] = useState(stored?.initialDesignSpec || null)
  const [baseImageUrl, setBaseImageUrl] = useState(stored?.baseImageUrl || null)
  const [sourceType, setSourceType] = useState(stored?.sourceType || 'dataset')
  const [datasetSampleMeta, setDatasetSampleMeta] = useState(stored?.datasetSampleMeta || null)
  const [job, setJob] = useState(null)
  const [selectedVariation, setSelectedVariation] = useState(stored?.selectedVariation || null)
  const [selectedProduct, setSelectedProduct] = useState(stored?.selectedProduct || 'Saree')
  const [selectedRegion, setSelectedRegion] = useState(stored?.selectedRegion || 'Telangana (Pochampally)')

  useEffect(() => {
    try {
      const compactVariation = selectedVariation
        ? { ...selectedVariation, image_url: selectedVariation.image_url?.slice(0, 250000) }
        : null
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          conditions,
          designSpec,
          initialDesignSpec,
          baseImageUrl: baseImageUrl?.slice(0, 1200000) || null,
          sourceType,
          datasetSampleMeta,
          selectedVariation: compactVariation,
          selectedProduct,
          selectedRegion,
        })
      )
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    conditions,
    designSpec,
    initialDesignSpec,
    baseImageUrl,
    sourceType,
    datasetSampleMeta,
    selectedVariation,
    selectedProduct,
    selectedRegion,
  ])

  return (
    <WorkflowContext.Provider
      value={{
        conditions,
        setConditions,
        designSpec,
        setDesignSpec,
        initialDesignSpec,
        setInitialDesignSpec,
        baseImageUrl,
        setBaseImageUrl,
        sourceType,
        setSourceType,
        datasetSampleMeta,
        setDatasetSampleMeta,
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
