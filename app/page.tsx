'use client'

import { useState } from 'react'
import { Dices, Download, RefreshCw, Filter, Settings, TrendingUp } from 'lucide-react'

type Bet = number[]

export default function Home() {
  const [bets, setBets] = useState<Bet[]>([])
  const [numBets, setNumBets] = useState<number>(6)
  const [betSize, setBetSize] = useState<number>(15)
  const [useClosings, setUseClosings] = useState<boolean>(false)
  const [closingType, setClosingType] = useState<string>('garantia-11')

  // Filtros
  const [filterOddEven, setFilterOddEven] = useState<boolean>(false)
  const [minOdd, setMinOdd] = useState<number>(6)
  const [maxOdd, setMaxOdd] = useState<number>(9)

  const [filterPrimes, setFilterPrimes] = useState<boolean>(false)
  const [minPrimes, setMinPrimes] = useState<number>(4)
  const [maxPrimes, setMaxPrimes] = useState<number>(7)

  const [filterSequences, setFilterSequences] = useState<boolean>(false)
  const [maxSequence, setMaxSequence] = useState<number>(3)

  const [filterSum, setFilterSum] = useState<boolean>(false)
  const [minSum, setMinSum] = useState<number>(120)
  const [maxSum, setMaxSum] = useState<number>(220)

  const [filterColumns, setFilterColumns] = useState<boolean>(false)
  const [minPerColumn, setMinPerColumn] = useState<number>(2)
  const [maxPerColumn, setMaxPerColumn] = useState<number>(4)

  const isPrime = (num: number): boolean => {
    if (num < 2) return false
    for (let i = 2; i <= Math.sqrt(num); i++) {
      if (num % i === 0) return false
    }
    return true
  }

  const countOdds = (bet: Bet): number => {
    return bet.filter(n => n % 2 === 1).length
  }

  const countPrimes = (bet: Bet): number => {
    return bet.filter(n => isPrime(n)).length
  }

  const getMaxSequence = (bet: Bet): number => {
    const sorted = [...bet].sort((a, b) => a - b)
    let maxSeq = 1
    let currentSeq = 1

    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] === sorted[i-1] + 1) {
        currentSeq++
        maxSeq = Math.max(maxSeq, currentSeq)
      } else {
        currentSeq = 1
      }
    }

    return maxSeq
  }

  const getSum = (bet: Bet): number => {
    return bet.reduce((sum, n) => sum + n, 0)
  }

  const getColumnDistribution = (bet: Bet): number[] => {
    const columns = [0, 0, 0, 0, 0]
    bet.forEach(num => {
      const col = Math.floor((num - 1) / 5)
      columns[col]++
    })
    return columns
  }

  const applyFilters = (bet: Bet): boolean => {
    if (filterOddEven) {
      const odds = countOdds(bet)
      if (odds < minOdd || odds > maxOdd) return false
    }

    if (filterPrimes) {
      const primes = countPrimes(bet)
      if (primes < minPrimes || primes > maxPrimes) return false
    }

    if (filterSequences) {
      const seq = getMaxSequence(bet)
      if (seq > maxSequence) return false
    }

    if (filterSum) {
      const sum = getSum(bet)
      if (sum < minSum || sum > maxSum) return false
    }

    if (filterColumns) {
      const cols = getColumnDistribution(bet)
      for (const count of cols) {
        if (count < minPerColumn || count > maxPerColumn) return false
      }
    }

    return true
  }

  const generateRandomBet = (size: number): Bet => {
    const numbers = new Set<number>()
    while (numbers.size < size) {
      numbers.add(Math.floor(Math.random() * 25) + 1)
    }
    return Array.from(numbers).sort((a, b) => a - b)
  }

  const generateClosing = (size: number, type: string): Bet[] => {
    // Desdobramento com garantia de acertos
    // Gera um pool de números maior e aplica fechamento
    const poolSize = size + 3
    const pool: number[] = []
    const numbers = new Set<number>()

    while (numbers.size < poolSize) {
      numbers.add(Math.floor(Math.random() * 25) + 1)
    }
    pool.push(...Array.from(numbers).sort((a, b) => a - b))

    const closings: Bet[] = []

    // Diferentes estratégias de fechamento
    if (type === 'garantia-11') {
      // Garantia de 11 pontos se acertar 15
      const combinations = type === 'garantia-11' ?
        Math.min(Math.floor(factorial(poolSize) / (factorial(size) * factorial(poolSize - size))), 50) : 10

      for (let i = 0; i < combinations; i++) {
        const bet = generateCombinationFromPool(pool, size, i)
        if (applyFilters(bet)) {
          closings.push(bet)
        }
      }
    } else if (type === 'desdobramento-total') {
      // Desdobramento total - mais apostas
      const maxBets = 30
      for (let i = 0; i < maxBets; i++) {
        const bet = generateCombinationFromPool(pool, size, i)
        if (applyFilters(bet)) {
          closings.push(bet)
        }
      }
    } else if (type === 'reduzido') {
      // Fechamento reduzido
      const maxBets = 12
      for (let i = 0; i < maxBets; i++) {
        const bet = generateCombinationFromPool(pool, size, i)
        if (applyFilters(bet)) {
          closings.push(bet)
        }
      }
    }

    return closings.length > 0 ? closings : [generateRandomBet(size)]
  }

  const factorial = (n: number): number => {
    if (n <= 1) return 1
    return n * factorial(n - 1)
  }

  const generateCombinationFromPool = (pool: number[], size: number, seed: number): Bet => {
    // Gera combinações diferentes baseadas no seed
    const shuffled = [...pool]
    let currentSeed = seed

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = currentSeed % (i + 1)
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
      currentSeed = Math.floor(currentSeed / (i + 1)) + 1
    }

    return shuffled.slice(0, size).sort((a, b) => a - b)
  }

  const generateBets = () => {
    if (useClosings) {
      const closingBets = generateClosing(betSize, closingType)
      setBets(closingBets)
    } else {
      const newBets: Bet[] = []
      let attempts = 0
      const maxAttempts = numBets * 100

      while (newBets.length < numBets && attempts < maxAttempts) {
        const bet = generateRandomBet(betSize)
        if (applyFilters(bet)) {
          newBets.push(bet)
        }
        attempts++
      }

      if (newBets.length === 0) {
        alert('Não foi possível gerar apostas com os filtros selecionados. Tente ajustar os parâmetros.')
      }

      setBets(newBets)
    }
  }

  const exportToCSV = () => {
    if (bets.length === 0) return

    const csv = bets.map((bet, idx) =>
      `Jogo ${idx + 1},${bet.join(',')}`
    ).join('\n')

    const blob = new Blob([`Número do Jogo,Dezenas\n${csv}`], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'apostas-lotofacil.csv'
    a.click()
  }

  const exportToTXT = () => {
    if (bets.length === 0) return

    const txt = bets.map((bet, idx) =>
      `Jogo ${String(idx + 1).padStart(3, '0')}: ${bet.map(n => String(n).padStart(2, '0')).join(' - ')}`
    ).join('\n')

    const blob = new Blob([txt], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'apostas-lotofacil.txt'
    a.click()
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <Dices className="w-10 h-10" />
            Gerador Lotofácil Pro
          </h1>
          <p className="text-blue-200 text-lg">Sistema completo com fechamentos, desdobramentos e filtros avançados</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Configurações Básicas */}
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Configurações Básicas
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-white mb-2">Tipo de Aposta</label>
                <div className="space-y-2">
                  <label className="flex items-center text-white cursor-pointer">
                    <input
                      type="radio"
                      checked={!useClosings}
                      onChange={() => setUseClosings(false)}
                      className="mr-2"
                    />
                    Apostas Simples
                  </label>
                  <label className="flex items-center text-white cursor-pointer">
                    <input
                      type="radio"
                      checked={useClosings}
                      onChange={() => setUseClosings(true)}
                      className="mr-2"
                    />
                    Fechamentos/Desdobramentos
                  </label>
                </div>
              </div>

              {!useClosings && (
                <div>
                  <label className="block text-white mb-2">Quantidade de Jogos</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={numBets}
                    onChange={(e) => setNumBets(parseInt(e.target.value) || 1)}
                    className="w-full px-4 py-2 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:border-white"
                  />
                </div>
              )}

              {useClosings && (
                <div>
                  <label className="block text-white mb-2">Tipo de Fechamento</label>
                  <select
                    value={closingType}
                    onChange={(e) => setClosingType(e.target.value)}
                    className="w-full px-4 py-2 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:border-white"
                  >
                    <option value="garantia-11">Garantia 11 pontos</option>
                    <option value="desdobramento-total">Desdobramento Total</option>
                    <option value="reduzido">Fechamento Reduzido</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-white mb-2">Dezenas por Jogo</label>
                <select
                  value={betSize}
                  onChange={(e) => setBetSize(parseInt(e.target.value))}
                  className="w-full px-4 py-2 rounded-lg bg-white/20 text-white border border-white/30 focus:outline-none focus:border-white"
                >
                  {[15, 16, 17, 18, 19, 20].map(size => (
                    <option key={size} value={size}>{size} números</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Filtros Parte 1 */}
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtros - Parte 1
            </h2>

            <div className="space-y-4">
              <div>
                <label className="flex items-center text-white cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={filterOddEven}
                    onChange={(e) => setFilterOddEven(e.target.checked)}
                    className="mr-2"
                  />
                  Filtrar Pares/Ímpares
                </label>
                {filterOddEven && (
                  <div className="pl-6 space-y-2">
                    <div>
                      <label className="block text-white text-sm mb-1">Mínimo de Ímpares</label>
                      <input
                        type="number"
                        min="0"
                        max={betSize}
                        value={minOdd}
                        onChange={(e) => setMinOdd(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm mb-1">Máximo de Ímpares</label>
                      <input
                        type="number"
                        min="0"
                        max={betSize}
                        value={maxOdd}
                        onChange={(e) => setMaxOdd(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center text-white cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={filterPrimes}
                    onChange={(e) => setFilterPrimes(e.target.checked)}
                    className="mr-2"
                  />
                  Filtrar Números Primos
                </label>
                {filterPrimes && (
                  <div className="pl-6 space-y-2">
                    <div>
                      <label className="block text-white text-sm mb-1">Mínimo de Primos</label>
                      <input
                        type="number"
                        min="0"
                        max={betSize}
                        value={minPrimes}
                        onChange={(e) => setMinPrimes(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm mb-1">Máximo de Primos</label>
                      <input
                        type="number"
                        min="0"
                        max={betSize}
                        value={maxPrimes}
                        onChange={(e) => setMaxPrimes(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center text-white cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={filterSequences}
                    onChange={(e) => setFilterSequences(e.target.checked)}
                    className="mr-2"
                  />
                  Filtrar Sequências
                </label>
                {filterSequences && (
                  <div className="pl-6">
                    <label className="block text-white text-sm mb-1">Sequência Máxima</label>
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={maxSequence}
                      onChange={(e) => setMaxSequence(parseInt(e.target.value) || 2)}
                      className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Filtros Parte 2 */}
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Filtros - Parte 2
            </h2>

            <div className="space-y-4">
              <div>
                <label className="flex items-center text-white cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={filterSum}
                    onChange={(e) => setFilterSum(e.target.checked)}
                    className="mr-2"
                  />
                  Filtrar Soma dos Números
                </label>
                {filterSum && (
                  <div className="pl-6 space-y-2">
                    <div>
                      <label className="block text-white text-sm mb-1">Soma Mínima</label>
                      <input
                        type="number"
                        min="0"
                        max="500"
                        value={minSum}
                        onChange={(e) => setMinSum(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm mb-1">Soma Máxima</label>
                      <input
                        type="number"
                        min="0"
                        max="500"
                        value={maxSum}
                        onChange={(e) => setMaxSum(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center text-white cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={filterColumns}
                    onChange={(e) => setFilterColumns(e.target.checked)}
                    className="mr-2"
                  />
                  Filtrar por Colunas
                </label>
                {filterColumns && (
                  <div className="pl-6 space-y-2">
                    <div>
                      <label className="block text-white text-sm mb-1">Mínimo por Coluna</label>
                      <input
                        type="number"
                        min="0"
                        max="5"
                        value={minPerColumn}
                        onChange={(e) => setMinPerColumn(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm mb-1">Máximo por Coluna</label>
                      <input
                        type="number"
                        min="0"
                        max="5"
                        value={maxPerColumn}
                        onChange={(e) => setMaxPerColumn(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-1 rounded bg-white/20 text-white border border-white/30 text-sm"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4">
                <p className="text-white text-xs bg-blue-500/20 p-2 rounded">
                  <strong>Dica:</strong> Os filtros ajudam a gerar apostas com padrões específicos baseados em análises estatísticas.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-wrap gap-4 justify-center mb-8">
          <button
            onClick={generateBets}
            className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold text-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            <RefreshCw className="w-6 h-6" />
            Gerar Apostas
          </button>

          {bets.length > 0 && (
            <>
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl font-bold text-lg hover:from-blue-600 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <Download className="w-6 h-6" />
                Exportar CSV
              </button>
              <button
                onClick={exportToTXT}
                className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-xl font-bold text-lg hover:from-purple-600 hover:to-pink-700 transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <Download className="w-6 h-6" />
                Exportar TXT
              </button>
            </>
          )}
        </div>

        {/* Resultados */}
        {bets.length > 0 && (
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-6">
              Apostas Geradas ({bets.length} {bets.length === 1 ? 'jogo' : 'jogos'})
            </h2>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bets.map((bet, idx) => (
                <div key={idx} className="bg-white/20 rounded-lg p-4 border border-white/30">
                  <div className="text-white font-bold mb-3">Jogo {String(idx + 1).padStart(3, '0')}</div>
                  <div className="grid grid-cols-5 gap-2">
                    {bet.map((num) => (
                      <div
                        key={num}
                        className="bg-gradient-to-br from-yellow-400 to-orange-500 text-purple-900 font-bold rounded-full w-10 h-10 flex items-center justify-center text-sm shadow-lg"
                      >
                        {String(num).padStart(2, '0')}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 text-xs text-blue-200 space-y-1">
                    <div>Ímpares: {countOdds(bet)} | Pares: {bet.length - countOdds(bet)}</div>
                    <div>Primos: {countPrimes(bet)} | Soma: {getSum(bet)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {bets.length === 0 && (
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-12 border border-white/20 text-center">
            <Dices className="w-16 h-16 text-white/50 mx-auto mb-4" />
            <p className="text-white/70 text-lg">
              Configure os parâmetros e clique em "Gerar Apostas" para começar
            </p>
          </div>
        )}

        {/* Informações */}
        <div className="mt-8 bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20">
          <h3 className="text-xl font-bold text-white mb-4">Sobre o Sistema</h3>
          <div className="text-blue-200 space-y-2">
            <p><strong>Fechamentos:</strong> Estratégias que garantem um número mínimo de acertos caso você acerte determinada quantidade de números.</p>
            <p><strong>Desdobramentos:</strong> Distribui os números selecionados em múltiplas apostas de forma otimizada.</p>
            <p><strong>Filtros:</strong> Permitem gerar apostas com características específicas baseadas em análises estatísticas.</p>
            <p><strong>Garantia 11 pontos:</strong> Se acertar 15 números no pool, garante pelo menos 11 pontos em uma das apostas.</p>
          </div>
        </div>
      </div>
    </main>
  )
}
