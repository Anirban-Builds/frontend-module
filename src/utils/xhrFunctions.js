export function xhrUpload(url, formData, onProgress, onCancel) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    onCancel?.(()=> xhr.abort())
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100))
    })

    xhr.addEventListener('load', () => resolve(JSON.parse(xhr.responseText)))
    xhr.addEventListener('abort', ()=>{onProgress?.(0)})
    xhr.addEventListener('error', reject)
    xhr.open('POST', url)
    xhr.send(formData)
  })
}

export function xhrDownload(url, onProgress, onCancel) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    onCancel?.(() => xhr.abort())
    xhr.responseType = 'blob'
    xhr.addEventListener('progress', (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100))
    })

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response)
      else reject(new Error(`Download failed: ${xhr.status}`))
    })
    xhr.addEventListener('abort', () => { onProgress?.(0) })
    xhr.addEventListener('error', reject)

    xhr.open('GET', url)
    xhr.send()
  })
}