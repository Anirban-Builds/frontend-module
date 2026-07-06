export const truncateFileName = (name, maxLength = 15) => {
    if (!name) return ""
    const lastDot = name.lastIndexOf(".")
    if (lastDot === -1 || lastDot === 0) return name

    const ext = name.slice(lastDot)
    const baseName = name.slice(0, lastDot)

    const width = window.innerWidth
    let ratio = 1
    if (width < 400) ratio = 0.4
    else if (width < 600) ratio = 0.5
    else if (width < 900) ratio = 0.85

    const scaledMaxLength = Math.floor(maxLength * ratio)

    if (baseName.length <= scaledMaxLength) return name

    return `${baseName.slice(0, scaledMaxLength)}...${ext}`
}