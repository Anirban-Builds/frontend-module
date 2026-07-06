export const PreviewFile = ({previewUrl, msg, defaultText}) => {

  switch (true) {
    case msg.fileType.startsWith("image/"):
      return <img src={previewUrl[msg.id]}/>

    case msg.fileType.startsWith("video/"):
      return <video src={previewUrl[msg.id]} controls controlsList="nodownload"/>

    case msg.fileType.startsWith("audio/"):
      return <audio src={previewUrl[msg.id]} controls
      />

    case msg.fileType === "application/pdf":
      return <iframe src={`${previewUrl[msg.id]}`} frameBorder="0" title={msg.fileName}
      style={{width : "90%"}}/>

    default:
      return (
        <div className="default-div" style={{ display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 20px",
        gap: "10px" ,
        color : "#fff",
        fontSize : "15px",
        border : "1px solid #fff",
        borderRadius : "99px"}}>
        {defaultText || "Cannot preview this file ☹️"}
        </div>
      )
  }
}