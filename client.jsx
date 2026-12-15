import React from 'react'
import { hydrateRoot } from 'react-dom/client'
import { Home } from './Home.jsx'
import { Data } from './Data.jsx'
import { Contributors } from './Contributors.jsx'

const props = JSON.parse(document.getElementById('page-data').textContent)
const Page = props.sources ? Data : props.contributors ? Contributors : Home
hydrateRoot(document.getElementById('index'), <Page {...props} />)
