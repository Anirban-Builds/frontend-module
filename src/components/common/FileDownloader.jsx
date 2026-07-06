// import { useState } from "react"
import "../../styles/component/filedownload.css"
import ARROW_IMG from "../../assets/images/arrow.png"
import { truncateFileName } from "../../utils/TruncateFileName"

const FileDownload = ({
    index,
    msg,
    FileDownloadFunction,
    downloadstate,
    cancelRef})=>{
    const totalCircumference = 339.292
    const percent = downloadstate[msg.id] || 0
    const strokeDashoffset = totalCircumference - ( percent / 100) * totalCircumference
    return(
        <div className="file-received">
             <div className="file-received-icon">
            <svg viewBox="0 0 120 120">
            <circle className="bg" cx="60" cy="60" r="54"/>
            <circle className="fill" cx="60" cy="60" r="54"
            style={{ strokeDashoffset: strokeDashoffset }}
            />
            </svg>
            {!percent ?
        <button onClick={(e)=>{e.stopPropagation()
            FileDownloadFunction(msg.fileLink, index)}}><img src={ARROW_IMG} alt="↓" /></button>:
        <button onClick={(e)=>{
            e.stopPropagation()
            if (cancelRef.current) {cancelRef.current()}}}>✕</button>
        }
        </div>
        <div className="file-text-div">{truncateFileName(msg.fileName, 45)}</div>
        </div>

    )
}

export default FileDownload