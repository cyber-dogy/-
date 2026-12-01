import ctypes,re,unicodedata
K=ctypes.windll.kernel32
K.LCMapStringEx.argtypes=[ctypes.c_wchar_p,ctypes.c_uint32,ctypes.c_wchar_p,ctypes.c_int,ctypes.c_wchar_p,ctypes.c_int,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_ssize_t]
K.LCMapStringEx.restype=ctypes.c_int
def norm(s):
    if not s:
        return ''
    b = ctypes.create_unicode_buffer(len(s) * 3 + 8)
    assert K.LCMapStringEx('zh-CN', 33554432, s, len(s), b, len(b), None, None, 0) > 0
    return re.sub('[^\\u3400-\\u9fffA-Za-z0-9]', '', unicodedata.normalize('NFKC', b.value)).lower()

def norm_map(s):
    chars = []
    index = []
    offset = 0
    for ch in s:
        z = offset + len(ch.encode('utf-16-le')) // 2
        n = norm(ch)
        for c in n:
            chars.append(c)
            index.append([offset, z])
        offset = z
    joined = ''.join(chars)
    assert joined == norm(s), 'Context-sensitive normalization cannot be mapped safely'
    return (joined, index)

def unique_equal_map(expected, recognized):
    m, n = (len(expected), len(recognized))
    f = [[0] * (n + 1) for _ in range(m + 1)]
    b = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        f[i][0] = i
    for j in range(n + 1):
        f[0][j] = j
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            f[i][j] = min(f[i - 1][j] + 1, f[i][j - 1] + 1, f[i - 1][j - 1] + (expected[i - 1] != recognized[j - 1]))
    for i in range(m, -1, -1):
        for j in range(n, -1, -1):
            if i == m:
                b[i][j] = n - j
            elif j == n:
                b[i][j] = m - i
            else:
                b[i][j] = min(b[i + 1][j] + 1, b[i][j + 1] + 1, b[i + 1][j + 1] + (expected[i] != recognized[j]))
    cost = f[m][n]
    choices = [set() for _ in range(n)]
    other = [False] * n
    for i in range(m + 1):
        for j in range(n):
            if f[i][j] + 1 + b[i][j + 1] == cost:
                other[j] = True
            if i < m and f[i][j] + (expected[i] != recognized[j]) + b[i + 1][j + 1] == cost:
                if expected[i] == recognized[j]:
                    choices[j].add(i)
                else:
                    other[j] = True
    return (choices, other, cost)
