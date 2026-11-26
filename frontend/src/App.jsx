import './App.css'
import { useRef, useState } from 'react'

function App() {
  const fileInputRef = useRef(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileError, setFileError] = useState('')

  const openFilePicker = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.click()
    }
  }

  const formatFileSize = (bytes) => {
    if (bytes < 1024) {
      return `${bytes} bytes`
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`
    }

    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    const fileName = file.name.toLowerCase()
    const hasAllowedExtension =
      fileName.endsWith('.pdf') || fileName.endsWith('.docx')

    if (!hasAllowedExtension) {
      setSelectedFile(null)
      setFileError('Please choose a PDF or DOCX document.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null)
      setFileError('This file is over 10 MB. Please choose a smaller document.')
      return
    }

    setFileError('')
    setSelectedFile(file)
  }

  const removeFile = () => {
    setSelectedFile(null)
    setFileError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <main className="app">
      <header className="navbar">
        <div className="logo">पन्ना<span>.</span></div>
        <span className="tagline">Legal documents, made human.</span>
      </header>

      <section className="hero">
        <p className="eyebrow">UNDERSTAND BEFORE YOU SIGN</p>

        <h1>
          Legal language is complicated.
          <br />
          <span>Understanding it shouldn't be.</span>
        </h1>

        <p className="description">
          Upload a legal document. Panna helps you understand
          the clauses, obligations, deadlines and risks in
          simple language.
        </p>

        <div className="upload-card">
          <div className="upload-icon">↑</div>
          <h2>Bring your document</h2>
          <p>Upload a PDF or DOCX file to get started.</p>
          <input
            ref={fileInputRef}
            id="document-upload"
            className="file-input"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileChange}
            aria-label="Choose a PDF or DOCX document"
            aria-describedby={fileError ? 'file-error' : 'file-help'}
            tabIndex="-1"
          />
          <button
            type="button"
            onClick={openFilePicker}
            aria-controls="document-upload"
          >
            {selectedFile ? 'Choose another document' : 'Choose a document'}
          </button>

          {selectedFile && (
            <div className="selected-file" role="status" aria-live="polite">
              <div className="selected-file-details">
                <span className="selected-file-name">{selectedFile.name}</span>
                <span className="selected-file-size">
                  {formatFileSize(selectedFile.size)}
                </span>
              </div>
              <button
                type="button"
                className="remove-file"
                onClick={removeFile}
                aria-label={`Remove ${selectedFile.name}`}
              >
                Remove
              </button>
            </div>
          )}

          {fileError && (
            <p id="file-error" className="file-error" role="alert">
              {fileError}
            </p>
          )}
          <span id="file-help" className="visually-hidden">
            Select one PDF or DOCX file no larger than 10 MB.
          </span>
          <small>PDF or DOCX · Your document stays yours</small>
        </div>

        <p className="disclaimer">
          Panna explains legal documents for understanding.
          It does not provide legal advice.
        </p>
      </section>
    </main>
  )
}

export default App