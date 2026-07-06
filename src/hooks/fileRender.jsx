import { useEffect } from "react"
import { getFile } from "../utils/filecache"
import FILE_IMG from "../assets/images/file.png"
import { truncateFileName } from "../utils/TruncateFileName"
import { AudioPlayer } from "../components/common/audioplayer"

// was not sure it keep it in common/components folder
export const FileRender = ({msg, previewUrl, setPreviewUrl})=>{
        useEffect(()=>{
        let url
        // let cancelled = false
        (async () => {
            let blob = await getFile(msg.id, 'chatroom-app', 'files')
            if (!blob) {
                const res = await fetch(msg.fileLink)
                blob = await res.blob()
            }
            if (blob.type !== msg.fileType) {
                blob = new Blob([blob], { type: msg.fileType })
            }
            // if(!cancelled){
                url = URL.createObjectURL(blob)
                setPreviewUrl(prev => ({ ...prev, [msg.id]: url }))
            }
        // }
    )()
         return () => {
            // cancelled = true
            if (url) URL.revokeObjectURL(url)
        }}, [msg.fileLink])

    if (msg.fileType.startsWith("image/")) return <img src={previewUrl[msg.id]} className="chat-image" />
    if (msg.fileType.startsWith("video/")) return <video src={previewUrl[msg.id]} controls
    controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
    disablePictureInPicture
    className="chat-video" />
    if (msg.fileType.startsWith("audio/")) return <AudioPlayer src={previewUrl[msg.id]}/>
    return <div className="file-name"
    style={{display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 20px",
        gap : "10px",
    }}
    >
        <div className="img-div" style={{marginRight : "auto"}}>
        <img src={FILE_IMG} alt="📄" style={{
        width: "50px",
        height: "auto",
    }}/>
    </div>
    <div className="text-div" style={{whiteSpace : "nowrap" ,
        fontSize: "13px",
        background : "inherit",
        }}>
        {truncateFileName(msg.fileName, 40)}</div></div>
    }
