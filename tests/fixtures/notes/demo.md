# 示例笔记（Markdown 渲染测试）

这一份只用来检查渲染器支持的语法，不是书库内容。

## 文字与列表

**加粗**、*斜体*、`行内代码`。

- 列表一
  - 嵌套
- 列表二

1. 有序一
2. 有序二

## 表格

| 物质 | 沸点 / °C |
|---|---|
| 水 | 100 |
| 乙醇 | 78 |

## 公式

行内公式 $E = h\nu$ 与 $\Delta G = \Delta H - T\Delta S$。

$$
\psi_{2p_z}(r,\theta) = \frac{1}{4\sqrt{2\pi}}\left(\frac{Z}{a_0}\right)^{3/2}\frac{Zr}{a_0}e^{-Zr/2a_0}\cos\theta \tag{1}
$$

$$k = A\,e^{-E_a/RT} \tag{2.3}$$

## Callout

> [!note] 节面
> 径向节面数为 $n-l-1$，角向节面数为 $l$。

> [!warning]
> 没有标题的警告框。

> 普通引用。

## 链接与图片

见 [[分子轨道]] 与 [[不存在的笔记|别名]]。

![[mo-diagram.svg|300]]

![[missing.png]]

## 代码块

```python
print("hello")
```

```dataview
TABLE file.name FROM "chem"
```
