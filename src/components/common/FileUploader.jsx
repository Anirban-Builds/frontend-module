import { useState, useEffect, useRef } from "react"
import Cancelbutton from "./Cancelbtn"
import { truncateFileName } from "../../utils/TruncateFileName"
import ARROW_IMG from "../../assets/images/arrow.png"
import TICK_IMG from "../../assets/images/correct.png"
import "../../styles/component/fileuploader.css"

const Fileuploader = ({submitState=true,
                        setState,
                        uploadText,
                        inputId,
                        file,
                        accept="image/*",
                        fileUploadFunction=null,
                        fileUploadDeps,
                        uploadstate,
                        cancelRef}) => {

    const[preview, setPreview] = useState({type : null, url : null, name : null})
    const [dragOver, setDragOver] = useState(false)
    const inputRef = useRef(null)
    const totalCircumference = 339.292
    const strokeDashoffset = totalCircumference - (uploadstate / 100) * totalCircumference

    const handleFileChange = (e) =>{
    if(e.target.files){
        handleFile(e.target.files[0])
    }}

    const handleFile = (file) =>{
        setState(file)
        setPreview({ type: file.type, url: URL.createObjectURL(file), name : file.name })
    }

    const handleDrag = (e) => {
        e.preventDefault()
        setDragOver(true)
    }

    const handleDrop = (e) =>{
        e.preventDefault()
        setDragOver(false)
        handleFile(e.dataTransfer.files[0])
    }

    useEffect(() => {
    if (!file || file.object=== null) {
        setPreview({type : null, url : null, name : null})
         if (inputRef.current) inputRef.current.value = ""
    }
    else if (file instanceof Blob) handleFile(file)
}, [file])

return (
        <div
        className={`drop-zone ${dragOver ? "drag-over" : ""} ${fileUploadDeps ? "upload":""}`}
        onDragOver={handleDrag}
        onDragLeave={()=>{setDragOver(false)}}
        onDrop={handleDrop}>
        {preview.type ?
        (
        <div className="preview">
        { fileUploadDeps ?
        <>
        <div className="file-upload">
            <svg viewBox="0 0 120 120">
            <circle className="bg" cx="60" cy="60" r="54"/>
            <circle className="fill" cx="60" cy="60" r="54"
             style={{ strokeDashoffset: strokeDashoffset }}
            />
            </svg>
        {!uploadstate ? <button onClick={()=>fileUploadFunction()}><img src={ARROW_IMG} alt="↑" /></button>
        : uploadstate == 100 ? <button onClick={(e) => { e.preventDefault(); e.stopPropagation() }}>
            <img src={TICK_IMG} alt="OK" /></button>: <button onClick={()=>{if (cancelRef.current) {cancelRef.current()}}}>✕</button>}
        </div>
        <div className="file-name">{truncateFileName(preview.name)}</div>
        </>
        :
        (preview.type.startsWith("image/") ?
        <img src={preview.url} alt="Preview" /> :
         <div className="file-name">📄 {preview.name}</div>)}
        {!submitState ? "":
        <Cancelbutton
        // className="cancel-btn"
        setState={() => {
        setPreview({type : null, url : null, name : null})
        setState(null)}}
        make_elem_null={true}
        elem_id={inputId}/>}
        </div>) :
        (<div className="custom-file-upload"
        onClick={() => document.getElementById(inputId).click()}>
        {uploadText? uploadText : "Upload Cover Image"}
        </div>)}
        <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        id={inputId}
        hidden />
        </div>
    )
}

export default Fileuploader